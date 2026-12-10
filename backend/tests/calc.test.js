const test = require("node:test");
const assert = require("node:assert/strict");
const {
  calcularMonto,
  periodoDe,
  validarClase,
  totalPendiente,
  agruparPendientes,
  proximoCorte,
  round2
} = require("../src/calc");

test("calcula el monto de una clase con la tarifa por hora", () => {
  assert.equal(calcularMonto(2.5, 120), 300);
  assert.equal(calcularMonto(1.5, 95), 142.5);
  assert.equal(calcularMonto(0.5, 110), 55);
});

test("rechaza horas o tarifas inválidas", () => {
  assert.throws(() => calcularMonto(0, 100), /horas/i);
  assert.throws(() => calcularMonto(2, -10), /tarifa/i);
  assert.throws(() => calcularMonto("abc", 100), /horas/i);
});

test("obtiene el periodo mensual de una fecha ISO", () => {
  assert.equal(periodoDe("2026-12-10"), "2026-12");
  assert.throws(() => periodoDe("10/12/2026"), /AAAA-MM-DD/);
});

test("valida los datos mínimos de una clase", () => {
  assert.equal(
    validarClase({
      fecha: "2026-12-10",
      materia: "Meteorología",
      horas: 2,
      instructor: { id: 1 }
    }),
    true
  );
  assert.throws(
    () => validarClase({ fecha: "2026-12-10", materia: "", horas: 0, instructor: null }),
    /materia/i
  );
});

test("suma únicamente las clases pendientes", () => {
  const clases = [
    { estado: "pendiente", monto: 100.1 },
    { estado: "pagado", monto: 500 },
    { estado: "pendiente", monto: 99.9 }
  ];
  assert.equal(totalPendiente(clases), 200);
});

test("agrupa clases pendientes por instructor y ordena por total", () => {
  const grupos = agruparPendientes([
    { instructor_id: 1, instructor: "Ana", tarifa_hora: 100, horas: 2, monto: 200, estado: "pendiente" },
    { instructor_id: 2, instructor: "Luis", tarifa_hora: 80, horas: 4, monto: 320, estado: "pendiente" },
    { instructor_id: 1, instructor: "Ana", tarifa_hora: 100, horas: 1, monto: 100, estado: "pendiente" }
  ]);
  assert.equal(grupos.length, 2);
  assert.equal(grupos[0].instructor, "Luis");
  assert.equal(grupos[1].total, 300);
  assert.equal(grupos[1].horas, 3);
});

test("calcula el próximo corte sin salir del mes", () => {
  const corte = proximoCorte(15, new Date(2026, 11, 10));
  assert.equal(corte.getFullYear(), 2026);
  assert.equal(corte.getMonth(), 11);
  assert.equal(corte.getDate(), 15);

  const siguiente = proximoCorte(15, new Date(2026, 11, 20));
  assert.equal(siguiente.getMonth(), 0);
  assert.equal(siguiente.getFullYear(), 2027);
});

test("redondea montos a dos decimales", () => {
  assert.equal(round2(10.005), 10.01);
  assert.equal(round2(99.994), 99.99);
});
