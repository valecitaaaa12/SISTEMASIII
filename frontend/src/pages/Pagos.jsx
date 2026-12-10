import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import Icon from "../components/Icons.jsx";
import { Avatar, Badge, ConfirmDialog, Empty, Modal, Skeleton } from "../components/UI.jsx";
import { fecha, money, horas as fmtHoras, periodoLargo, periodoLocal } from "../format.js";

const METODOS = ["Transferencia", "Efectivo", "QR", "Otro"];

const FORM_INICIAL = {
  fecha_pago: new Date().toISOString().slice(0, 10),
  metodo: "Transferencia",
  referencia: "",
  notas: ""
};

export default function Pagos({ token, notify }) {
  const [pagos, setPagos] = useState([]);
  const [instructores, setInstructores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filtros lista
  const [periodoFiltro, setPeriodoFiltro] = useState(periodoLocal());
  const [instructorFiltro, setInstructorFiltro] = useState("");

  // Modal nuevo pago
  const [modal, setModal] = useState(false);
  const [pendientes, setPendientes] = useState([]);
  const [instrSelec, setInstrSelec] = useState("");
  const [clasesSelec, setClasesSelec] = useState(new Set());
  const [form, setForm] = useState(FORM_INICIAL);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  // Modal detalle
  const [detalle, setDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  // Anular pago
  const [porAnular, setPorAnular] = useState(null);
  const [anulando, setAnulando] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (periodoFiltro) params.set("periodo", periodoFiltro);
      if (instructorFiltro) params.set("instructor_id", instructorFiltro);
      const [listaPagos, listaInstr] = await Promise.all([
        api(`/pagos?${params}`, { token }),
        api("/instructores", { token })
      ]);
      setPagos(listaPagos);
      setInstructores(listaInstr);
    } catch (err) {
      setError(err.message);
      if (err.status !== 401) notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [token, notify, periodoFiltro, instructorFiltro]);

  useEffect(() => { cargar(); }, [cargar]);

  async function abrirNuevoPago() {
    setFormError("");
    setForm(FORM_INICIAL);
    setInstrSelec("");
    setClasesSelec(new Set());
    setPendientes([]);
    setModal(true);

    try {
      const clases = await api("/clases?estado=pendiente", { token });
      setPendientes(clases);
      if (clases.length > 0) {
        const primerInstr = String(clases[0].instructor_id);
        setInstrSelec(primerInstr);
      }
    } catch (err) {
      setFormError(err.message);
    }
  }

  const clasesFiltradas = useMemo(
    () => pendientes.filter((c) => instrSelec && String(c.instructor_id) === instrSelec),
    [pendientes, instrSelec]
  );

  const instructoresConPendientes = useMemo(() => {
    const ids = new Set(pendientes.map((c) => String(c.instructor_id)));
    return instructores.filter((i) => ids.has(String(i.id)));
  }, [pendientes, instructores]);

  function toggleClase(id) {
    setClasesSelec((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(id)) nuevo.delete(id);
      else nuevo.add(id);
      return nuevo;
    });
  }

  function seleccionarTodas() {
    setClasesSelec(new Set(clasesFiltradas.map((c) => c.id)));
  }

  const montoSeleccionado = useMemo(
    () => clasesFiltradas
      .filter((c) => clasesSelec.has(c.id))
      .reduce((s, c) => s + Number(c.monto), 0),
    [clasesFiltradas, clasesSelec]
  );

  async function registrarPago(event) {
    event.preventDefault();
    if (!clasesSelec.size) {
      setFormError("Selecciona al menos una clase para registrar el pago.");
      return;
    }
    setBusy(true);
    setFormError("");
    try {
      await api("/pagos", {
        token,
        method: "POST",
        body: {
          instructor_id: Number(instrSelec),
          fecha_pago: form.fecha_pago,
          metodo: form.metodo,
          referencia: form.referencia || null,
          notas: form.notas || null,
          clase_ids: [...clasesSelec]
        }
      });
      notify(`Pago de ${money(montoSeleccionado)} registrado correctamente.`);
      setModal(false);
      await cargar();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function verDetalle(pago) {
    setCargandoDetalle(true);
    setDetalle({ ...pago, clases: [] });
    try {
      const data = await api(`/pagos/${pago.id}`, { token });
      setDetalle(data);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setCargandoDetalle(false);
    }
  }

  async function anular() {
    if (!porAnular) return;
    setAnulando(true);
    try {
      await api(`/pagos/${porAnular.id}`, { token, method: "DELETE" });
      notify("Pago anulado. Las clases volvieron al estado pendiente.");
      setPorAnular(null);
      setDetalle(null);
      await cargar();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setAnulando(false);
    }
  }

  const totales = useMemo(
    () => pagos.reduce(
      (acc, p) => ({ monto: acc.monto + Number(p.monto_total), clases: acc.clases + (p.clases_pagadas || 0) }),
      { monto: 0, clases: 0 }
    ),
    [pagos]
  );

  return (
    <div className="page">
      <section className="page-head">
        <div>
          <span className="eyebrow">CICLO DE PAGOS</span>
          <h2>Registro de pagos</h2>
          <p className="muted">
            Selecciona las clases pendientes de un instructor y registra el pago.
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-primary" onClick={abrirNuevoPago}>
            <Icon name="mas" size={16} /> Nuevo pago
          </button>
        </div>
      </section>

      {/* Filtros */}
      <div className="toolbar card">
        <input
          type="month"
          value={periodoFiltro}
          onChange={(e) => setPeriodoFiltro(e.target.value)}
          aria-label="Filtrar por periodo"
        />
        <select
          value={instructorFiltro}
          onChange={(e) => setInstructorFiltro(e.target.value)}
          aria-label="Filtrar por instructor"
        >
          <option value="">Todos los instructores</option>
          {instructores.map((i) => (
            <option key={i.id} value={i.id}>{i.nombre}</option>
          ))}
        </select>
        <button type="button" className="link-btn" onClick={() => { setPeriodoFiltro(""); setInstructorFiltro(""); }}>
          Limpiar
        </button>
        <span className="toolbar-count">
          {pagos.length} pagos · {money(totales.monto)}
        </span>
      </div>

      {loading && <Skeleton rows={4} />}

      {!loading && error && (
        <div className="card error-state">
          <Icon name="alerta" size={24} />
          <h3>No se pudieron cargar los pagos</h3>
          <p>{error}</p>
          <button type="button" className="btn btn-primary" onClick={cargar}>Reintentar</button>
        </div>
      )}

      {!loading && !error && pagos.length === 0 && (
        <div className="card">
          <Empty icon="pagos" title="Sin pagos en este periodo"
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={abrirNuevoPago}>
                <Icon name="mas" size={15} /> Registrar pago
              </button>
            }
          >
            Cambia el filtro de periodo o registra un nuevo pago.
          </Empty>
        </div>
      )}

      {!loading && !error && pagos.length > 0 && (
        <section className="card table-card">
          <div className="card-head">
            <div>
              <span className="eyebrow">{periodoFiltro ? periodoLargo(periodoFiltro) : "Todos los periodos"}</span>
              <h3>{pagos.length} pagos registrados</h3>
            </div>
            <span className="table-total">
              Total del periodo: <strong>{money(totales.monto)}</strong>
            </span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Fecha</th>
                  <th>Instructor</th>
                  <th>Método</th>
                  <th>Referencia</th>
                  <th className="num">Clases</th>
                  <th className="num">Monto</th>
                  <th aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {pagos.map((pago) => (
                  <tr key={pago.id}>
                    <td className="muted-cell">#{String(pago.id).padStart(4, "0")}</td>
                    <td className="nowrap">{fecha(pago.fecha_pago)}</td>
                    <td className="strong-cell">{pago.instructor}</td>
                    <td>
                      <Badge tone="ok">{pago.metodo}</Badge>
                    </td>
                    <td className="muted-cell">{pago.referencia || "—"}</td>
                    <td className="num">{pago.clases_pagadas}</td>
                    <td className="num strong-cell">{money(pago.monto_total)}</td>
                    <td className="actions-cell">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => verDetalle(pago)}
                        aria-label={`Ver detalle del pago #${pago.id}`}
                        title="Ver detalle"
                      >
                        <Icon name="ojo" size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => setPorAnular(pago)}
                        aria-label={`Anular pago #${pago.id}`}
                        title="Anular pago"
                      >
                        <Icon name="basura" size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal nuevo pago */}
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Registrar pago"
        subtitle="CICLO DE PAGOS"
        wide
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModal(false)} disabled={busy}>
              Cancelar
            </button>
            <button type="submit" form="form-pago" className="btn btn-primary" disabled={busy || !clasesSelec.size}>
              {busy ? "Registrando…" : `Registrar ${money(montoSeleccionado)}`}
            </button>
          </>
        }
      >
        <form id="form-pago" className="form-grid" onSubmit={registrarPago}>
          <label className="field field-full">
            <span>Instructor <i>*</i></span>
            <select
              value={instrSelec}
              onChange={(e) => { setInstrSelec(e.target.value); setClasesSelec(new Set()); }}
              required
            >
              <option value="" disabled>Selecciona un instructor</option>
              {instructoresConPendientes.map((i) => (
                <option key={i.id} value={i.id}>{i.nombre}</option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Fecha de pago <i>*</i></span>
            <input
              type="date"
              value={form.fecha_pago}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setForm((f) => ({ ...f, fecha_pago: e.target.value }))}
              required
            />
          </label>

          <label className="field">
            <span>Método de pago <i>*</i></span>
            <select
              value={form.metodo}
              onChange={(e) => setForm((f) => ({ ...f, metodo: e.target.value }))}
              required
            >
              {METODOS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>

          <label className="field">
            <span>Referencia / N° comprobante</span>
            <input
              value={form.referencia}
              onChange={(e) => setForm((f) => ({ ...f, referencia: e.target.value }))}
              placeholder="TRF-00123"
              maxLength={120}
            />
          </label>

          <label className="field">
            <span>Notas</span>
            <input
              value={form.notas}
              onChange={(e) => setForm((f) => ({ ...f, notas: e.target.value }))}
              placeholder="Observaciones adicionales"
              maxLength={500}
            />
          </label>

          {instrSelec && clasesFiltradas.length > 0 && (
            <div className="clases-selector field-full">
              <div className="selector-head">
                <span className="eyebrow">CLASES PENDIENTES</span>
                <button type="button" className="link-btn" onClick={seleccionarTodas}>
                  Seleccionar todas
                </button>
              </div>
              <div className="clases-list">
                {clasesFiltradas.map((clase) => (
                  <label key={clase.id} className={`clase-item ${clasesSelec.has(clase.id) ? "selected" : ""}`}>
                    <input
                      type="checkbox"
                      checked={clasesSelec.has(clase.id)}
                      onChange={() => toggleClase(clase.id)}
                    />
                    <span className="clase-info">
                      <strong>{clase.materia}</strong>
                      <small>{fecha(clase.fecha)} · {fmtHoras(clase.horas)}</small>
                    </span>
                    <span className="clase-monto">{money(clase.monto)}</span>
                  </label>
                ))}
              </div>
              <div className="selector-total">
                <span>{clasesSelec.size} clases seleccionadas</span>
                <strong>{money(montoSeleccionado)}</strong>
              </div>
            </div>
          )}

          {instrSelec && clasesFiltradas.length === 0 && (
            <p className="form-note field-full">
              Este instructor no tiene clases pendientes de pago.
            </p>
          )}

          {!instrSelec && (
            <p className="form-note field-full">
              Selecciona un instructor para ver sus clases pendientes.
            </p>
          )}

          {formError && (
            <p className="alert alert-error field-full" role="alert">
              <Icon name="alerta" size={16} /> {formError}
            </p>
          )}
        </form>
      </Modal>

      {/* Modal detalle */}
      <Modal
        open={Boolean(detalle)}
        onClose={() => setDetalle(null)}
        title={detalle ? `Pago #${String(detalle.id).padStart(4, "0")}` : ""}
        subtitle="DETALLE DEL PAGO"
        wide
        footer={
          <button type="button" className="btn btn-ghost" onClick={() => setDetalle(null)}>
            Cerrar
          </button>
        }
      >
        {detalle && (
          <div className="detalle-pago">
            <div className="detalle-header">
              <Avatar nombre={detalle.instructor} />
              <div>
                <h3>{detalle.instructor}</h3>
                <span className="muted">{fecha(detalle.fecha_pago)} · {detalle.metodo}</span>
              </div>
              <strong className="detalle-monto">{money(detalle.monto_total)}</strong>
            </div>

            {detalle.banco && (
              <div className="detalle-banco">
                <Icon name="banco" size={15} />
                <span>{detalle.banco}{detalle.cuenta ? ` · ${detalle.cuenta}` : ""}</span>
              </div>
            )}

            {detalle.referencia && (
              <p className="detalle-ref">
                <strong>Referencia:</strong> {detalle.referencia}
              </p>
            )}

            {detalle.notas && (
              <p className="detalle-ref">
                <strong>Notas:</strong> {detalle.notas}
              </p>
            )}

            {cargandoDetalle ? (
              <Skeleton rows={3} />
            ) : (
              <table className="data-table" style={{ marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Materia</th>
                    <th className="num">Horas</th>
                    <th className="num">Tarifa</th>
                    <th className="num">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {(detalle.clases || []).map((c) => (
                    <tr key={c.id}>
                      <td className="nowrap">{fecha(c.fecha)}</td>
                      <td>{c.materia}</td>
                      <td className="num">{fmtHoras(c.horas)}</td>
                      <td className="num muted-cell">{money(c.tarifa_hora)}</td>
                      <td className="num strong-cell">{money(c.monto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </Modal>

      {/* Confirmar anulación */}
      <ConfirmDialog
        open={Boolean(porAnular)}
        onClose={() => setPorAnular(null)}
        onConfirm={anular}
        busy={anulando}
        title="Anular pago"
        confirmLabel="Anular pago"
        message={
          porAnular
            ? `Se anulará el pago de ${money(porAnular.monto_total)} a ${porAnular.instructor} del ${fecha(porAnular.fecha_pago)}. Las clases incluidas volverán al estado pendiente.`
            : ""
        }
      />
    </div>
  );
}
