const express = require("express");
const { pool } = require("../db");
const { asyncHandler, HttpError } = require("../errors");
const { requireAuth } = require("../auth");
const { texto, email, numero, booleano } = require("../validate");

const router = express.Router();
router.use(requireAuth);

const CAMPOS = `id, nombre, email, telefono, licencia, ci, tarifa_hora, banco, cuenta, activo, created_at`;

function normalizar(body) {
  return {
    nombre: texto(body?.nombre, "El nombre", { min: 3, max: 160 }),
    email: email(body?.email, { required: false }),
    telefono: texto(body?.telefono, "El teléfono", { required: false, max: 40 }),
    licencia: texto(body?.licencia, "La licencia", { required: false, max: 80 }),
    ci: texto(body?.ci, "El carnet de identidad", { required: false, max: 30 }),
    tarifa_hora: numero(body?.tarifa_hora, "La tarifa por hora", { min: 1, max: 100000 }),
    banco: texto(body?.banco, "El banco", { required: false, max: 120 }),
    cuenta: texto(body?.cuenta, "La cuenta", { required: false, max: 80 })
  };
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filtro = req.query.activo;
    let where = "";
    const params = [];
    if (filtro === "true" || filtro === "false") {
      params.push(filtro === "true");
      where = "WHERE activo = $1";
    }
    const { rows } = await pool.query(
      `SELECT ${CAMPOS} FROM instructores ${where}
       ORDER BY activo DESC, nombre ASC`,
      params
    );
    res.json(rows);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const datos = normalizar(req.body);
    const { rows } = await pool.query(
      `INSERT INTO instructores
        (nombre, email, telefono, licencia, ci, tarifa_hora, banco, cuenta)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING ${CAMPOS}`,
      [
        datos.nombre,
        datos.email,
        datos.telefono,
        datos.licencia,
        datos.ci,
        datos.tarifa_hora,
        datos.banco,
        datos.cuenta
      ]
    );
    res.status(201).json(rows[0]);
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const datos = normalizar(req.body);
    const { rows } = await pool.query(
      `UPDATE instructores SET
        nombre = $1, email = $2, telefono = $3, licencia = $4, ci = $5,
        tarifa_hora = $6, banco = $7, cuenta = $8
       WHERE id = $9
       RETURNING ${CAMPOS}`,
      [
        datos.nombre,
        datos.email,
        datos.telefono,
        datos.licencia,
        datos.ci,
        datos.tarifa_hora,
        datos.banco,
        datos.cuenta,
        req.params.id
      ]
    );
    if (!rows[0]) throw new HttpError(404, "El instructor no existe.");
    res.json(rows[0]);
  })
);

router.patch(
  "/:id/estado",
  asyncHandler(async (req, res) => {
    const activo = booleano(req.body?.activo, true);
    const { rows } = await pool.query(
      `UPDATE instructores SET activo = $1 WHERE id = $2 RETURNING ${CAMPOS}`,
      [activo, req.params.id]
    );
    if (!rows[0]) throw new HttpError(404, "El instructor no existe.");
    res.json(rows[0]);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const { rows: clases } = await pool.query(
      "SELECT COUNT(*)::int AS total FROM clases WHERE instructor_id = $1",
      [req.params.id]
    );
    if (clases[0].total > 0) {
      throw new HttpError(
        409,
        "No se puede eliminar: el instructor tiene clases registradas. Desactívalo en su lugar."
      );
    }
    const { rowCount } = await pool.query("DELETE FROM instructores WHERE id = $1", [
      req.params.id
    ]);
    if (!rowCount) throw new HttpError(404, "El instructor no existe.");
    res.json({ ok: true });
  })
);

module.exports = router;
