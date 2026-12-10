const { HttpError } = require("./errors");
const { esFechaISO } = require("./calc");

function texto(value, campo, { min = 1, max = 300, required = true } = {}) {
  const limpio = String(value ?? "").trim();
  if (!limpio) {
    if (!required) return null;
    throw new HttpError(400, `${campo} es obligatorio.`);
  }
  if (limpio.length < min) {
    throw new HttpError(400, `${campo} debe tener al menos ${min} caracteres.`);
  }
  if (limpio.length > max) {
    throw new HttpError(400, `${campo} no puede superar ${max} caracteres.`);
  }
  return limpio;
}

function email(value, { required = true } = {}) {
  const limpio = texto(value, "El correo electrónico", {
    min: 5,
    max: 200,
    required
  });
  if (!limpio) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(limpio)) {
    throw new HttpError(400, "El correo electrónico no es válido.");
  }
  return limpio.toLowerCase();
}

function numero(value, campo, { min = 0, max = 1e9, required = true } = {}) {
  if (value === "" || value === null || value === undefined) {
    if (!required) return null;
    throw new HttpError(400, `${campo} es obligatorio.`);
  }
  const n = Number(value);
  if (!Number.isFinite(n)) {
    throw new HttpError(400, `${campo} debe ser un número válido.`);
  }
  if (n < min || n > max) {
    throw new HttpError(400, `${campo} debe estar entre ${min} y ${max}.`);
  }
  return n;
}

function fecha(value, campo = "La fecha") {
  const limpio = texto(value, campo, { min: 10, max: 10 });
  if (!esFechaISO(limpio)) {
    throw new HttpError(400, `${campo} debe tener el formato AAAA-MM-DD.`);
  }
  const d = new Date(`${limpio}T12:00:00`);
  if (Number.isNaN(d.getTime())) {
    throw new HttpError(400, `${campo} no es una fecha válida.`);
  }
  return limpio;
}

function periodo(value, campo = "El periodo") {
  const limpio = texto(value, campo, { min: 7, max: 7 });
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(limpio)) {
    throw new HttpError(400, `${campo} debe tener el formato AAAA-MM.`);
  }
  return limpio;
}

function booleano(value, fallback = false) {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "1" || value === 1) return true;
  if (value === "false" || value === "0" || value === 0) return false;
  return fallback;
}

module.exports = { texto, email, numero, fecha, periodo, booleano };
