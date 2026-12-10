const express = require("express");
const { pool, withTransaction } = require("../db");
const { asyncHandler, HttpError } = require("../errors");
const { requireAuth } = require("../auth");
const { texto, numero, fecha, periodo } = require("../validate");
const { METODOS_PAGO, round2 } = require("../calc");

const router = express.Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const condiciones = [];
    const params = [];
    if (req.query.periodo) {
      params.push(periodo(req.query.periodo));
      condiciones.push(`p.periodo = $${params.length}`);
    }
    if (req.query.instructor_id) {
      params.push(Number(req.query.instructor_id));
      condiciones.push(`p.instructor_id = $${params.length}`);
    }
    const where = condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "";
    const { rows } = await pool.query(
      `SELECT p.id, p.instructor_id, i.nombre AS instructor, p.fecha_pago,
              p.periodo, p.metodo, p.referencia, p.notas, p.monto_total,
              p.created_at, COUNT(c.id)::int AS clases_pagadas
       FROM pagos p
       JOIN instructores i ON i.id = p.instructor_id
       LEFT JOIN clases c ON c.pago_id = p.id
       ${where}
       GROUP BY p.id, i.nombre
       ORDER BY p.fecha_pago DESC, p.id DESC
       LIMIT 300`,
      params
    );
    res.json(rows);
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT p.*, i.nombre AS instructor, i.banco, i.cuenta
       FROM pagos p JOIN instructores i ON i.id = p.instructor_id
       WHERE p.id = $1`,
      [req.params.id]
    );
    if (!rows[0]) throw new HttpError(404, "El pago no existe.");
    const { rows: clases } = await pool.query(
      `SELECT id, fecha, materia, horas, tarifa_hora, monto
       FROM clases WHERE pago_id = $1 ORDER BY fecha ASC`,
      [req.params.id]
    );
    res.json({ ...rows[0], clases });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const instructorId = numero(req.body?.instructor_id, "El instructor", {
      min: 1,
      max: 2147483647
    });
    const fechaPago = fecha(req.body?.fecha_pago, "La fecha de pago");
    const metodo = texto(req.body?.metodo, "El método de pago", { max: 30 });
    if (!METODOS_PAGO.includes(metodo)) {
      throw new HttpError(400, `Método inválido. Usa: ${METODOS_PAGO.join(", ")}.`);
    }
    const referencia = texto(req.body?.referencia, "La referencia", {
      required: false,
      max: 120
    });
    const notas = texto(req.body?.notas, "Las notas", { required: false, max: 500 });

    const ids = Array.from(
      new Set(
        (Array.isArray(req.body?.clase_ids) ? req.body.clase_ids : [])
          .map((id) => Number(id))
          .filter((id) => Number.isInteger(id) && id > 0)
      )
    );
    if (!ids.length) {
      throw new HttpError(400, "Selecciona al menos una clase para registrar el pago.");
    }

    const pago = await withTransaction(async (client) => {
      const { rows: clases } = await client.query(
        `SELECT c.id, c.instructor_id, c.monto, c.estado, i.nombre AS instructor
         FROM clases c JOIN instructores i ON i.id = c.instructor_id
         WHERE c.id = ANY($1::int[])
         FOR UPDATE OF c`,
        [ids]
      );
      if (clases.length !== ids.length) {
        throw new HttpError(404, "Una o más clases seleccionadas no existen.");
      }
      if (clases.some((c) => c.instructor_id !== instructorId)) {
        throw new HttpError(400, "Todas las clases deben pertenecer al mismo instructor.");
      }
      if (clases.some((c) => c.estado !== "pendiente")) {
        throw new HttpError(409, "Una o más clases ya fueron pagadas.");
      }

      const total = round2(clases.reduce((suma, c) => suma + Number(c.monto), 0));
      const periodoPago = fechaPago.slice(0, 7);

      const { rows: creado } = await client.query(
        `INSERT INTO pagos
          (instructor_id, fecha_pago, periodo, metodo, referencia, notas, monto_total)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [instructorId, fechaPago, periodoPago, metodo, referencia, notas, total]
      );
      await client.query(
        `UPDATE clases SET estado = 'pagado', pago_id = $1 WHERE id = ANY($2::int[])`,
        [creado[0].id, ids]
      );
      return { ...creado[0], instructor: clases[0].instructor, clases_pagadas: ids.length };
    });

    res.status(201).json(pago);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const anulado = await withTransaction(async (client) => {
      const { rows } = await client.query("SELECT id FROM pagos WHERE id = $1", [
        req.params.id
      ]);
      if (!rows[0]) throw new HttpError(404, "El pago no existe.");
      await client.query(
        "UPDATE clases SET estado = 'pendiente', pago_id = NULL WHERE pago_id = $1",
        [req.params.id]
      );
      await client.query("DELETE FROM pagos WHERE id = $1", [req.params.id]);
      return true;
    });
    res.json({ ok: anulado });
  })
);

module.exports = router;
