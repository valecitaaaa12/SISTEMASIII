const express = require("express");
const { pool } = require("../db");
const { asyncHandler } = require("../errors");
const { requireAuth } = require("../auth");
const { numero, booleano } = require("../validate");

const router = express.Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { rows } = await pool.query("SELECT * FROM configuracion WHERE id = 1");
    res.json(rows[0]);
  })
);

router.put(
  "/",
  asyncHandler(async (req, res) => {
    const diaCorte = numero(req.body?.dia_corte, "El día de corte", { min: 1, max: 28 });
    const notificarCorreo = booleano(req.body?.notificar_correo, true);
    const notificarApp = booleano(req.body?.notificar_app, true);

    const { rows } = await pool.query(
      `UPDATE configuracion SET
        dia_corte = $1,
        notificar_correo = $2,
        notificar_app = $3,
        actualizado_en = NOW()
       WHERE id = 1
       RETURNING *`,
      [Math.round(diaCorte), notificarCorreo, notificarApp]
    );
    res.json(rows[0]);
  })
);

module.exports = router;
