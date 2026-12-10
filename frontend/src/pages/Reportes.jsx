import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import Icon from "../components/Icons.jsx";
import Logo from "../components/Logo.jsx";
import { Badge, Empty, Skeleton, StatCard } from "../components/UI.jsx";
import {
  fecha,
  horas as fmtHoras,
  money,
  numero,
  periodoLargo,
  periodoLocal
} from "../format.js";

export default function Reportes({ token, notify }) {
  const [periodo, setPeriodo] = useState(periodoLocal());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const cargar = useCallback(
    async (mes = periodo) => {
      setLoading(true);
      setError("");
      try {
        setData(await api(`/reportes?periodo=${encodeURIComponent(mes)}`, { token }));
      } catch (err) {
        setError(err.message);
        if (err.status !== 401) notify(err.message, "error");
      } finally {
        setLoading(false);
      }
    },
    [token, notify, periodo]
  );

  useEffect(() => {
    cargar(periodo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodo, token]);

  const porcentajePagado = useMemo(() => {
    if (!data?.totales?.generado) return 0;
    return Math.min(Math.round((data.totales.pagado / data.totales.generado) * 100), 100);
  }, [data]);

  function exportarCSV() {
    if (!data) return;
    const filas = [
      ["AVIOR CORPORATION S.R.L. - Reporte de pagos a instructores"],
      ["Periodo", periodoLargo(data.periodo)],
      [],
      ["Instructor", "Clases", "Horas", "Generado (Bs)", "Pagado (Bs)", "Pendiente (Bs)"],
      ...data.instructores.map((fila) => [
        fila.instructor,
        fila.clases,
        Number(fila.horas),
        Number(fila.generado).toFixed(2),
        Number(fila.pagado).toFixed(2),
        Number(fila.pendiente).toFixed(2)
      ]),
      [
        "TOTAL",
        data.totales.clases,
        Number(data.totales.horas),
        Number(data.totales.generado).toFixed(2),
        Number(data.totales.pagado).toFixed(2),
        Number(data.totales.pendiente).toFixed(2)
      ]
    ];

    const csv =
      "\uFEFF" +
      filas
        .map((fila) =>
          fila.map((valor) => `"${String(valor ?? "").replace(/"/g, '""')}"`).join(";")
        )
        .join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `avior-reporte-${data.periodo}.csv`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
    notify("Reporte CSV descargado.");
  }

  return (
    <div className="page report-page">
      <div className="print-head">
        <Logo />
        <div>
          <strong>Reporte de pagos a instructores</strong>
          <span>{periodoLargo(data?.periodo || periodo)}</span>
        </div>
      </div>

      <section className="page-head">
        <div>
          <span className="eyebrow">ANÁLISIS MENSUAL</span>
          <h2>Reporte de pagos</h2>
          <p className="muted">
            Consulta lo generado, pagado y pendiente por instructor en cada periodo.
          </p>
        </div>
        <div className="head-actions">
          <input
            type="month"
            value={periodo}
            onChange={(event) => setPeriodo(event.target.value)}
            aria-label="Periodo del reporte"
          />
          <button type="button" className="btn btn-ghost" onClick={exportarCSV} disabled={!data}>
            <Icon name="descargar" size={16} /> CSV
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.print()}
            disabled={!data}
          >
            <Icon name="imprimir" size={16} /> Imprimir
          </button>
        </div>
      </section>

      {loading && <Skeleton rows={4} />}

      {!loading && error && (
        <div className="card error-state">
          <Icon name="alerta" size={24} />
          <h3>No se pudo generar el reporte</h3>
          <p>{error}</p>
          <button type="button" className="btn btn-primary" onClick={() => cargar()}>
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <>
          <section className="report-banner">
            <div>
              <span className="eyebrow eyebrow-light">PERIODO</span>
              <h3>{periodoLargo(data.periodo)}</h3>
              <p>{data.totales.clases} clases registradas en el periodo</p>
            </div>
            <div className="report-progress">
              <span>{porcentajePagado}% pagado</span>
              <div className="progress">
                <i style={{ width: `${porcentajePagado}%` }} />
              </div>
            </div>
          </section>

          <section className="stats-grid stats-grid-4">
            <StatCard
              label="TOTAL GENERADO"
              value={money(data.totales.generado)}
              detail={`${numero(data.totales.horas)} horas dictadas`}
              icon="reportes"
              tone="brand"
            />
            <StatCard
              label="PAGADO"
              value={money(data.totales.pagado)}
              detail={`${data.pagos.length} pagos en el periodo`}
              icon="check"
              tone="dark"
            />
            <StatCard
              label="PENDIENTE"
              value={money(data.totales.pendiente)}
              detail="Saldo por regularizar"
              icon="reloj"
              tone="soft"
            />
            <StatCard
              label="CLASES"
              value={numero(data.totales.clases)}
              detail="Registros del periodo"
              icon="clases"
              tone="light"
            />
          </section>

          <section className="card table-card">
            <div className="card-head">
              <div>
                <span className="eyebrow">DETALLE POR INSTRUCTOR</span>
                <h3>Resumen del periodo</h3>
              </div>
              <Badge tone="brand">{periodoLargo(data.periodo)}</Badge>
            </div>

            {data.instructores.length === 0 ? (
              <Empty icon="reportes" title="Sin movimientos en el periodo">
                No se registraron clases durante {periodoLargo(data.periodo)}.
              </Empty>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Instructor</th>
                      <th className="num">Clases</th>
                      <th className="num">Horas</th>
                      <th className="num">Generado</th>
                      <th className="num">Pagado</th>
                      <th className="num">Pendiente</th>
                      <th className="progress-cell">Avance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.instructores.map((fila) => {
                      const avance = fila.generado
                        ? Math.min(Math.round((fila.pagado / fila.generado) * 100), 100)
                        : 0;
                      return (
                        <tr key={fila.instructor_id}>
                          <td className="strong-cell">{fila.instructor}</td>
                          <td className="num">{fila.clases}</td>
                          <td className="num">{numero(fila.horas)}</td>
                          <td className="num">{money(fila.generado)}</td>
                          <td className="num">{money(fila.pagado)}</td>
                          <td className="num">
                            {Number(fila.pendiente) > 0 ? (
                              <strong className="text-brand">{money(fila.pendiente)}</strong>
                            ) : (
                              <span className="muted">—</span>
                            )}
                          </td>
                          <td className="progress-cell">
                            <div className="mini-progress">
                              <span>
                                <i style={{ width: `${avance}%` }} />
                              </span>
                              <small>{avance}%</small>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td>TOTAL DEL PERIODO</td>
                      <td className="num">{data.totales.clases}</td>
                      <td className="num">{numero(data.totales.horas)}</td>
                      <td className="num">{money(data.totales.generado)}</td>
                      <td className="num">{money(data.totales.pagado)}</td>
                      <td className="num">{money(data.totales.pendiente)}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>

          <section className="card table-card">
            <div className="card-head">
              <div>
                <span className="eyebrow">MOVIMIENTOS</span>
                <h3>Pagos registrados en el periodo</h3>
              </div>
              <span className="table-total">
                Total: <strong>{money(data.pagos.reduce((t, p) => t + Number(p.monto_total), 0))}</strong>
              </span>
            </div>

            {data.pagos.length === 0 ? (
              <Empty icon="recibo" title="Sin pagos en el periodo">
                Aún no se registraron pagos para {periodoLargo(data.periodo)}.
              </Empty>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Recibo</th>
                      <th>Fecha</th>
                      <th>Instructor</th>
                      <th>Método</th>
                      <th className="num">Clases</th>
                      <th className="num">Monto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.pagos.map((pago) => (
                      <tr key={pago.id}>
                        <td className="mono">#{String(pago.id).padStart(4, "0")}</td>
                        <td>{fecha(pago.fecha_pago)}</td>
                        <td className="strong-cell">{pago.instructor}</td>
                        <td>{pago.metodo}</td>
                        <td className="num">{pago.clases_pagadas}</td>
                        <td className="num strong-cell">{money(pago.monto_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <footer className="print-foot">
            <span>AVIOR CORPORATION S.R.L. · Sucre, Bolivia</span>
            <span>Generado el {fecha(new Date().toISOString())} · Documento interno</span>
          </footer>
        </>
      )}
    </div>
  );
}
