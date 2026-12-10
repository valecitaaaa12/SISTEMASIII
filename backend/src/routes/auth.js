const express = require("express");
const bcrypt = require("bcryptjs");
const { pool } = require("../db");
const { asyncHandler, HttpError } = require("../errors");
const { firmarToken, requireAuth } = require("../auth");
const { texto } = require("../validate");

const router = express.Router();

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const username = texto(req.body?.username, "El usuario", { max: 80 });
    const password = texto(req.body?.password, "La contraseña", { max: 200 });

    const { rows } = await pool.query(
      "SELECT id, username, nombre, password_hash FROM usuarios WHERE lower(username) = lower($1)",
      [username]
    );
    const usuario = rows[0];
    const valido = usuario ? await bcrypt.compare(password, usuario.password_hash) : false;
    if (!usuario || !valido) {
      throw new HttpError(401, "Usuario o contraseña incorrectos.");
    }

    res.json({
      token: firmarToken(usuario),
      user: { id: usuario.id, username: usuario.username, nombre: usuario.nombre }
    });
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { rows } = await pool.query(
      "SELECT id, username, nombre, created_at FROM usuarios WHERE id = $1",
      [req.usuario.sub]
    );
    if (!rows[0]) throw new HttpError(401, "La cuenta ya no existe.");
    res.json(rows[0]);
  })
);

router.post(
  "/password",
  requireAuth,
  asyncHandler(async (req, res) => {
    const actual = texto(req.body?.actual, "La contraseña actual", { max: 200 });
    const nueva = texto(req.body?.nueva, "La nueva contraseña", { min: 8, max: 200 });

    const { rows } = await pool.query("SELECT password_hash FROM usuarios WHERE id = $1", [
      req.usuario.sub
    ]);
    if (!rows[0]) throw new HttpError(401, "La cuenta ya no existe.");
    const valido = await bcrypt.compare(actual, rows[0].password_hash);
    if (!valido) throw new HttpError(400, "La contraseña actual no es correcta.");

    const hash = await bcrypt.hash(nueva, 10);
    await pool.query("UPDATE usuarios SET password_hash = $1 WHERE id = $2", [
      hash,
      req.usuario.sub
    ]);
    res.json({ ok: true, mensaje: "Contraseña actualizada correctamente." });
  })
);

module.exports = router;
