const MONEDA = new Intl.NumberFormat("es-BO", {
  style: "currency",
  currency: "BOB",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const NUMERO = new Intl.NumberFormat("es-BO", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});

export function money(value) {
  return MONEDA.format(Number(value || 0));
}

export function numero(value) {
  return NUMERO.format(Number(value || 0));
}

export function fecha(value, opciones = {}) {
  if (!value) return "—";
  const iso = String(value).slice(0, 10);
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("es-BO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...opciones
  });
}

export function fechaLarga(value) {
  if (!value) return "—";
  const iso = String(value).slice(0, 10);
  const date = new Date(`${iso}T12:00:00`);
  return date.toLocaleDateString("es-BO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

export function periodoLargo(periodo) {
  if (!periodo) return "Sin periodo";
  const [anio, mes] = String(periodo).split("-");
  const date = new Date(Number(anio), Number(mes) - 1, 1);
  if (Number.isNaN(date.getTime())) return "Sin periodo";
  const texto = date.toLocaleDateString("es-BO", { month: "long", year: "numeric" });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function periodoLocal(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function hoyISO(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

export function iniciales(nombre = "") {
  return String(nombre)
    .replace(/^(Cap\.|Tte\.|Ing\.|Lic\.|Sr\.|Sra\.)\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();
}

export function horas(value) {
  return `${NUMERO.format(Number(value || 0))} h`;
}
