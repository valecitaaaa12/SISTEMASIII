const express = require("express");
const { pool } = require("../db");
const { asyncHandler, HttpError } = require("../errors");
const { requireAuth } = require("../auth");
const { texto, numero, fecha, periodo } = require("../validate");
const { calcularMonto, validarClase } = require("../calc");

const router = express.Router();
router.use(requireAuth);

const SELECT_CLASE = `
  SELECT c.id, c.instructor_id, i.nombre AS instructor, c.fecha, c.materia,
         c.horas, c.tarifa_hora, c.monto, c.observacion, c.estado,
         c.pago_id, c.created_at
  FROM clases c
  JOIN instructores i ON i.id = c.instructor_id
`;

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const condiciones = [];
    const params = [];

    if (req.query.estado === "pendiente" || req.query.estado === "pagado") {
      params.push(req.query.estado);
      condiciones.push(`c.estado = $${params.length}`);
    }
    if (req.query.instructor_id) {
      params.push(Number(req.query.instructor_id));
      condiciones.push(`c.instructor_id = $${params.length}`);
    }
    if (req.query.periodo) {
      params.push(periodo(req.query.periodo));
      condiciones.push(`to_char(c.fecha, 'YYYY-MM') = $${params.length}`);
    }

    const where = condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "";
    const { rows } = await pool.query(
      `${SELECT_CLASE} ${where} ORDER BY c.fecha DESC, c.id DESC LIMIT 500`,
      params
    );
    res.json(rows);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const instructorId = numero(req.body?.instructor_id, "El instructor", {
      min: 1,
      max: 2147483647
    });
    const fechaClase = fecha(req.body?.fecha);
    const materia = texto(req.body?.materia, "La materia", { min: 2, max: 200 });
    const horas = numero(req.body?.horas, "Las horas", { min: 0.5, max: 24 });
    const observacion = texto(req.body?.observacion, "La observación", {
      required: false,
      max: 500
    });

    const { rows: instructores } = await pool.query(
      "SELECT id, nombre, tarifa_hora, activo FROM instructores WHERE id = $1",
      [instructorId]
    );
    const instructor = instructores[0];
    if (!instructor) throw new HttpError(404, "El instructor no existe.");
    if (!instructor.activo) {
      throw new HttpError(409, "El instructor está inactivo. Actívalo para registrar clases.");
    }

    validarClase({ fecha: fechaClase, materia, horas, instructor });

    const tarifa = Number(instructor.tarifa_hora);
    const monto = calcularMonto(horas, tarifa);

    const { rows } = await pool.query(
      `INSERT INTO clases
        (instructor_id, fecha, materia, horas, tarifa_hora, monto, observacion)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id`,
      [instructorId, fechaClase, materia, horas, tarifa, monto, observacion]
    );

    const { rows: creada } = await pool.query(`${SELECT_CLASE} WHERE c.id = $1`, [rows[0].id]);
    res.status(201).json(creada[0]);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const { rows } = await pool.query("SELECT estado FROM clases WHERE id = $1", [
      req.params.id
    ]);
    if (!rows[0]) throw new HttpError(404, "La clase no existe.");
    if (rows[0].estado === "pagado") {
      throw new HttpError(409, "No puedes eliminar una clase que ya fue pagada.");
    }
    await pool.query("DELETE FROM clases WHERE id = $1", [req.params.id]);
    res.json({ ok: true });
  })
);

module.exports = router;
