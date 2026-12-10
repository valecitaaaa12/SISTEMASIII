const express = require("express");
const { pool } = require("../db");
const { asyncHandler } = require("../errors");
const { requireAuth } = require("../auth");
const { periodo } = require("../validate");
const { proximoCorte, round2 } = require("../calc");

const router = express.Router();
router.use(requireAuth);

function periodosUltimosMeses(cantidad = 6) {
  const hoy = new Date();
  const lista = [];
  for (let i = cantidad - 1; i >= 0; i -= 1) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    lista.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return lista;
}

router.get(
  "/resumen",
  asyncHandler(async (req, res) => {
    const [
      totales,
      pendientes,
      ultimosPagos,
      generado,
      pagado,
      configuracion
    ] = await Promise.all([
      pool.query(`
        SELECT
          COALESCE((SELECT SUM(monto) FROM clases WHERE estado = 'pendiente'), 0)::float AS por_pagar,
          (SELECT COUNT(*) FROM clases WHERE estado = 'pendiente')::int AS clases_pendientes,
          COALESCE((SELECT SUM(monto_total) FROM pagos
                    WHERE date_trunc('month', fecha_pago) = date_trunc('month', CURRENT_DATE)), 0)::float AS pagado_mes,
          (SELECT COUNT(*) FROM instructores WHERE activo)::int AS instructores_activos,
          (SELECT COUNT(*) FROM instructores)::int AS instructores_total,
          COALESCE((SELECT SUM(horas) FROM clases
                    WHERE date_trunc('month', fecha) = date_trunc('month', CURRENT_DATE)), 0)::float AS horas_mes,
          (SELECT COUNT(*) FROM pagos
           WHERE date_trunc('month', fecha_pago) = date_trunc('month', CURRENT_DATE))::int AS pagos_mes
      `),
      pool.query(`
        SELECT i.id AS instructor_id, i.nombre AS instructor, i.tarifa_hora,
               i.banco, i.cuenta, i.email, i.telefono,
               COUNT(c.id)::int AS clases,
               COALESCE(SUM(c.horas), 0)::float AS horas,
               COALESCE(SUM(c.monto), 0)::float AS total
        FROM instructores i
        JOIN clases c ON c.instructor_id = i.id AND c.estado = 'pendiente'
        GROUP BY i.id
        ORDER BY total DESC
      `),
      pool.query(`
        SELECT p.id, p.instructor_id, i.nombre AS instructor, p.fecha_pago,
               p.periodo, p.metodo, p.referencia, p.monto_total
        FROM pagos p JOIN instructores i ON i.id = p.instructor_id
        ORDER BY p.fecha_pago DESC, p.id DESC
        LIMIT 6
      `),
      pool.query(`
        SELECT to_char(fecha, 'YYYY-MM') AS periodo, SUM(monto)::float AS total
        FROM clases
        WHERE fecha >= date_trunc('month', CURRENT_DATE) - INTERVAL '5 months'
        GROUP BY 1
      `),
      pool.query(`
        SELECT periodo, SUM(monto_total)::float AS total
        FROM pagos
        WHERE fecha_pago >= date_trunc('month', CURRENT_DATE) - INTERVAL '5 months'
        GROUP BY 1
      `),
      pool.query("SELECT dia_corte FROM configuracion WHERE id = 1")
    ]);

    const generadoPorPeriodo = new Map(generado.rows.map((r) => [r.periodo, r.total]));
    const pagadoPorPeriodo = new Map(pagado.rows.map((r) => [r.periodo, r.total]));
    const serie = periodosUltimosMeses(6).map((p) => ({
      periodo: p,
      generado: round2(generadoPorPeriodo.get(p) || 0),
      pagado: round2(pagadoPorPeriodo.get(p) || 0)
    }));

    const diaCorte = configuracion.rows[0]?.dia_corte || 15;
    const corte = proximoCorte(diaCorte);

    res.json({
      totales: totales.rows[0],
      pendientes: pendientes.rows,
      ultimos_pagos: ultimosPagos.rows,
      serie,
      corte: {
        dia: diaCorte,
        fecha: `${corte.getFullYear()}-${String(corte.getMonth() + 1).padStart(2, "0")}-${String(corte.getDate()).padStart(2, "0")}`
      }
    });
  })
);

router.get(
  "/reportes",
  asyncHandler(async (req, res) => {
    const hoy = new Date();
    const porDefecto = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
    const mes = periodo(req.query.periodo || porDefecto);

    const [instructores, pagos] = await Promise.all([
      pool.query(
        `
        SELECT i.id AS instructor_id, i.nombre AS instructor, i.tarifa_hora,
               COUNT(c.id)::int AS clases,
               COALESCE(SUM(c.horas), 0)::float AS horas,
               COALESCE(SUM(c.monto), 0)::float AS generado,
               COALESCE(SUM(CASE WHEN c.estado = 'pagado' THEN c.monto ELSE 0 END), 0)::float AS pagado,
               COALESCE(SUM(CASE WHEN c.estado = 'pendiente' THEN c.monto ELSE 0 END), 0)::float AS pendiente
        FROM clases c
        JOIN instructores i ON i.id = c.instructor_id
        WHERE to_char(c.fecha, 'YYYY-MM') = $1
        GROUP BY i.id
        ORDER BY generado DESC
        `,
        [mes]
      ),
      pool.query(
        `SELECT p.id, i.nombre AS instructor, p.fecha_pago, p.metodo,
                p.referencia, p.monto_total, COUNT(c.id)::int AS clases_pagadas
         FROM pagos p
         JOIN instructores i ON i.id = p.instructor_id
         LEFT JOIN clases c ON c.pago_id = p.id
         WHERE p.periodo = $1
         GROUP BY p.id, i.nombre
         ORDER BY p.fecha_pago ASC`,
        [mes]
      )
    ]);

    const filas = instructores.rows;
    const totales = filas.reduce(
      (acc, fila) => ({
        clases: acc.clases + fila.clases,
        horas: round2(acc.horas + fila.horas),
        generado: round2(acc.generado + fila.generado),
        pagado: round2(acc.pagado + fila.pagado),
        pendiente: round2(acc.pendiente + fila.pendiente)
      }),
      { clases: 0, horas: 0, generado: 0, pagado: 0, pendiente: 0 }
    );

    res.json({ periodo: mes, totales, instructores: filas, pagos: pagos.rows });
  })
);

module.exports = router;
