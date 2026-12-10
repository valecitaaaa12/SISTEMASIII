const jwt = require("jsonwebtoken");
const { HttpError } = require("./errors");
const config = require("./config");

function firmarToken(usuario) {
  return jwt.sign(
    { sub: usuario.id, username: usuario.username, nombre: usuario.nombre },
    config.jwtSecret,
    { expiresIn: "12h" }
  );
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [tipo, token] = header.split(" ");
  if (tipo !== "Bearer" || !token) {
    return next(new HttpError(401, "Debes iniciar sesión para continuar."));
  }
  try {
    req.usuario = jwt.verify(token, config.jwtSecret);
    return next();
  } catch {
    return next(new HttpError(401, "La sesión expiró. Vuelve a iniciar sesión."));
  }
}

module.exports = { firmarToken, requireAuth };
