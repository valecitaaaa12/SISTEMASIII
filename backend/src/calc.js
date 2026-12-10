/**
 * Reglas de negocio puras del control de pagos.
 * Se mantienen sin dependencias para poder probarlas de forma aislada.
 */

const METODOS_PAGO = ["Transferencia", "Efectivo", "QR", "Otro"];

function round2(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return n;
  return Number(`${Math.round(Number(`${n}e2`))}e-2`);
}

function calcularMonto(horas, tarifaHora) {
  const h = Number(horas);
  const t = Number(tarifaHora);
  if (!Number.isFinite(h) || h <= 0) {
    throw new Error("Las horas deben ser un número mayor a cero.");
  }
  if (!Number.isFinite(t) || t <= 0) {
    throw new Error("La tarifa por hora debe ser un número mayor a cero.");
  }
  return round2(h * t);
}

function esFechaISO(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
}

function periodoDe(fecha) {
  const valor = String(fecha || "");
  if (!esFechaISO(valor)) {
    throw new Error("La fecha debe tener el formato AAAA-MM-DD.");
  }
  return valor.slice(0, 7);
}

function validarClase({ fecha, materia, horas, instructor }) {
  const errores = [];
  if (!esFechaISO(fecha)) errores.push("La fecha es obligatoria (AAAA-MM-DD).");
  if (!String(materia || "").trim() || String(materia).trim().length < 2) {
    errores.push("La materia debe tener al menos 2 caracteres.");
  }
  const h = Number(horas);
  if (!Number.isFinite(h) || h <= 0 || h > 24) {
    errores.push("Las horas deben estar entre 0.5 y 24.");
  }
  if (!instructor) errores.push("Selecciona un instructor.");
  if (errores.length) {
    const error = new Error(errores.join(" "));
    error.status = 400;
    throw error;
  }
  return true;
}

function totalPendiente(clases) {
  return round2(
    (clases || [])
      .filter((c) => c.estado === "pendiente")
      .reduce((total, c) => total + Number(c.monto || 0), 0)
  );
}

function agruparPendientes(clases) {
  const grupos = new Map();
  for (const clase of clases || []) {
    if (clase.estado !== "pendiente") continue;
    const key = clase.instructor_id;
    if (!grupos.has(key)) {
      grupos.set(key, {
        instructor_id: key,
        instructor: clase.instructor,
        tarifa_hora: Number(clase.tarifa_hora || 0),
        clases: [],
        total: 0,
        horas: 0
      });
    }
    const grupo = grupos.get(key);
    grupo.clases.push(clase);
    grupo.total = round2(grupo.total + Number(clase.monto || 0));
    grupo.horas = round2(grupo.horas + Number(clase.horas || 0));
  }
  return [...grupos.values()].sort((a, b) => b.total - a.total);
}

function proximoCorte(diaCorte, hoy = new Date()) {
  const dia = Math.min(Math.max(Number(diaCorte) || 15, 1), 28);
  const anio = hoy.getFullYear();
  const mes = hoy.getMonth();
  const hoyDia = hoy.getDate();
  const fecha =
    hoyDia <= dia ? new Date(anio, mes, dia) : new Date(anio, mes + 1, dia);
  return fecha;
}

module.exports = {
  METODOS_PAGO,
  round2,
  calcularMonto,
  periodoDe,
  esFechaISO,
  validarClase,
  totalPendiente,
  agruparPendientes,
  proximoCorte
};
