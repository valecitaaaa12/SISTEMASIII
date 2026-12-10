import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import Icon from "../components/Icons.jsx";
import { Avatar, Badge, Empty, Skeleton, StatCard } from "../components/UI.jsx";
import {
  fecha,
  horas as fmtHoras,
  money,
  numero,
  periodoLargo
} from "../format.js";

function mesCorto(periodo) {
  const [anio, mes] = String(periodo).split("-");
  return new Date(Number(anio), Number(mes) - 1, 1)
    .toLocaleDateString("es-BO", { month: "short" })
    .replace(".", "");
}

export default function Dashboard({ token, userName, onNavigate, notify }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await api("/resumen", { token }));
    } catch (err) {
      setError(err.message);
      if (err.status !== 401) notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [token, notify]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (loading && !data) {
    return (
      <div className="page">
        <Skeleton rows={5} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="page">
        <div className="card error-state">
          <Icon name="alerta" size={26} />
          <h3>No se pudo cargar el resumen</h3>
          <p>{error}</p>
          <button type="button" className="btn btn-primary" onClick={cargar}>
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  const { totales, pendientes, ultimos_pagos: pagos, serie, corte } = data;
  const maxSerie = Math.max(...serie.map((s) => Math.max(s.generado, s.pagado)), 1);
  const primerNombre = String(userName || "Administración").split(" ")[0];

  return (
    <div className="page">
      <section className="page-head">
        <div>
          <span className="eyebrow">PANEL DE CONTROL</span>
          <h2>Hola, {primerNombre}</h2>
          <p className="muted">
            Este es el estado de los pagos a instructores de AVIOR.
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-ghost" onClick={cargar} disabled={loading}>
            <Icon name="refrescar" size={16} />
            Actualizar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate("clases")}
          >
            <Icon name="mas" size={16} />
            Registrar clase
          </button>
        </div>
      </section>

      <section className="stats-grid">
        <StatCard
          label="TOTAL POR PAGAR"
          value={money(totales.por_pagar)}
          detail={`${totales.clases_pendientes} ${
            totales.clases_pendientes === 1 ? "clase pendiente" : "clases pendientes"
          }`}
          icon="pagos"
          tone="brand"
        />
        <StatCard
          label="PAGADO ESTE MES"
          value={money(totales.pagado_mes)}
          detail={`${totales.pagos_mes} ${
            totales.pagos_mes === 1 ? "pago registrado" : "pagos registrados"
          }`}
          icon="check"
          tone="dark"
        />
        <StatCard
          label="INSTRUCTORES ACTIVOS"
          value={numero(totales.instructores_activos)}
          detail={`de ${totales.instructores_total} en el directorio`}
          icon="usuarios"
          tone="light"
        />
        <StatCard
          label="HORAS ESTE MES"
          value={fmtHoras(totales.horas_mes)}
          detail="Horas de instrucción dictadas"
          icon="reloj"
          tone="soft"
        />
      </section>

      <div className="dash-grid">
        <section className="card pending-card">
          <div className="card-head">
            <div>
              <span className="eyebrow">RESUMEN FINANCIERO</span>
              <h3>Por pagar por instructor</h3>
            </div>
            <button
              type="button"
              className="link-btn"
              onClick={() => onNavigate("pagos")}
            >
              Ver pagos <Icon name="flecha" size={15} />
            </button>
          </div>

          {pendientes.length === 0 ? (
            <Empty
              icon="check"
              title="Todo al día"
              action={
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onNavigate("clases")}
                >
                  Registrar una clase
                </button>
              }
            >
              No hay pagos pendientes en este momento.
            </Empty>
          ) : (
            <div className="pending-list">
              {pendientes.slice(0, 6).map((persona, index) => (
                <button
                  type="button"
                  className="pending-row"
                  key={persona.instructor_id}
                  onClick={() => onNavigate("pagos")}
                >
                  <Avatar nombre={persona.instructor} dark={index === 0} />
                  <span className="pending-info">
                    <strong>{persona.instructor}</strong>
                    <small>
                      {persona.clases} {persona.clases === 1 ? "clase" : "clases"} ·{" "}
                      {fmtHoras(persona.horas)}
                    </small>
                  </span>
                  <span className="pending-amount">
                    <strong>{money(persona.total)}</strong>
                    <small>{money(persona.tarifa_hora)} / hora</small>
                  </span>
                  <Icon name="flecha" size={16} className="pending-arrow" />
                </button>
              ))}
            </div>
          )}
        </section>

        <aside className="corte-card">
          <div className="corte-top">
            <span className="eyebrow eyebrow-light">PRÓXIMO CORTE</span>
            <span className="corte-icon">
              <Icon name="calendario" size={19} />
            </span>
          </div>
          <strong className="corte-date">{fecha(corte.fecha)}</strong>
          <p>Día {corte.dia} de cada mes</p>
          <div className="corte-rule" />
          <div className="corte-total">
            <span>Pendiente acumulado</span>
            <strong>{money(totales.por_pagar)}</strong>
          </div>
          <button
            type="button"
            className="btn btn-light btn-block"
            onClick={() => onNavigate("pagos")}
          >
            Registrar pagos
            <Icon name="flecha" size={16} />
          </button>
          <span className="corte-foot">Puedes cambiar la fecha en Configuración.</span>
        </aside>
      </div>

      <div className="dash-grid dash-grid-even">
        <section className="card chart-card">
          <div className="card-head">
            <div>
              <span className="eyebrow">ÚLTIMOS 6 MESES</span>
              <h3>Generado vs. pagado</h3>
            </div>
            <Badge tone="brand">{periodoLargo(serie[serie.length - 1]?.periodo)}</Badge>
          </div>

          <div className="chart">
            {serie.map((punto) => (
              <div className="chart-col" key={punto.periodo}>
                <div className="chart-bars">
                  <span
                    className="bar bar-gen"
                    style={{ height: `${Math.max((punto.generado / maxSerie) * 100, 3)}%` }}
                    title={`Generado: ${money(punto.generado)}`}
                  />
                  <span
                    className="bar bar-pay"
                    style={{ height: `${Math.max((punto.pagado / maxSerie) * 100, 3)}%` }}
                    title={`Pagado: ${money(punto.pagado)}`}
                  />
                </div>
                <span className="chart-label">{mesCorto(punto.periodo)}</span>
              </div>
            ))}
          </div>

          <div className="legend">
            <span>
              <i className="dot dot-gen" /> Generado
            </span>
            <span>
              <i className="dot dot-pay" /> Pagado
            </span>
          </div>
        </section>

        <section className="card recent-card">
          <div className="card-head">
            <div>
              <span className="eyebrow">MOVIMIENTOS</span>
              <h3>Últimos pagos</h3>
            </div>
            <button
              type="button"
              className="link-btn"
              onClick={() => onNavigate("pagos")}
            >
              Historial <Icon name="flecha" size={15} />
            </button>
          </div>

          {pagos.length === 0 ? (
            <Empty icon="recibo" title="Aún no hay pagos registrados">
              Cuando registres un pago aparecerá aquí.
            </Empty>
          ) : (
            <div className="recent-list">
              {pagos.map((pago) => (
                <div className="recent-row" key={pago.id}>
                  <span className="recent-date">
                    <strong>{fecha(pago.fecha_pago, { year: undefined })}</strong>
                    <small>#{String(pago.id).padStart(4, "0")}</small>
                  </span>
                  <span className="recent-person">
                    <strong>{pago.instructor}</strong>
                    <small>{pago.metodo}{pago.referencia ? ` · ${pago.referencia}` : ""}</small>
                  </span>
                  <strong className="recent-amount">{money(pago.monto_total)}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
