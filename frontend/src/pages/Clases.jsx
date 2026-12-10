import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import Icon from "../components/Icons.jsx";
import { Badge, ConfirmDialog, Empty, Skeleton } from "../components/UI.jsx";
import {
  fecha,
  hoyISO,
  horas as fmtHoras,
  money,
  periodoLocal
} from "../format.js";

const FORM_INICIAL = () => ({
  instructor_id: "",
  fecha: hoyISO(),
  materia: "",
  horas: "2",
  observacion: ""
});

export default function Clases({ token, notify }) {
  const [clases, setClases] = useState([]);
  const [instructores, setInstructores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(FORM_INICIAL);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [estado, setEstado] = useState("todos");
  const [instructorFiltro, setInstructorFiltro] = useState("");
  const [periodo, setPeriodo] = useState(periodoLocal());
  const [busca, setBusca] = useState("");
  const [porEliminar, setPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [listaClases, listaInstructores] = await Promise.all([
        api("/clases", { token }),
        api("/instructores", { token })
      ]);
      setClases(listaClases);
      setInstructores(listaInstructores);
      setForm((actual) => {
        if (actual.instructor_id) return actual;
        const primero = listaInstructores.find((i) => i.activo);
        return { ...actual, instructor_id: primero ? String(primero.id) : "" };
      });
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

  const activos = useMemo(() => instructores.filter((i) => i.activo), [instructores]);

  const seleccionado = useMemo(
    () => instructores.find((i) => String(i.id) === String(form.instructor_id)),
    [instructores, form.instructor_id]
  );

  const montoEstimado = useMemo(() => {
    if (!seleccionado) return 0;
    return Number(form.horas || 0) * Number(seleccionado.tarifa_hora || 0);
  }, [seleccionado, form.horas]);

  const filtradas = useMemo(() => {
    const termino = busca.trim().toLowerCase();
    return clases.filter((clase) => {
      if (estado !== "todos" && clase.estado !== estado) return false;
      if (instructorFiltro && String(clase.instructor_id) !== String(instructorFiltro)) return false;
      if (periodo && !String(clase.fecha).slice(0, 7).startsWith(periodo)) return false;
      if (!termino) return true;
      return `${clase.materia} ${clase.instructor}`.toLowerCase().includes(termino);
    });
  }, [clases, estado, instructorFiltro, periodo, busca]);

  const totales = useMemo(
    () =>
      filtradas.reduce(
        (acc, clase) => ({
          horas: acc.horas + Number(clase.horas),
          monto: acc.monto + Number(clase.monto),
          pendiente: acc.pendiente + (clase.estado === "pendiente" ? Number(clase.monto) : 0)
        }),
        { horas: 0, monto: 0, pendiente: 0 }
      ),
    [filtradas]
  );

  function actualizar(campo, valor) {
    setForm((actual) => ({ ...actual, [campo]: valor }));
  }

  async function registrar(event) {
    event.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      await api("/clases", {
        token,
        method: "POST",
        body: {
          instructor_id: Number(form.instructor_id),
          fecha: form.fecha,
          materia: form.materia,
          horas: Number(form.horas),
          observacion: form.observacion || null
        }
      });
      notify("Clase registrada. El monto quedó calculado con la tarifa vigente.");
      setForm((actual) => ({
        ...actual,
        materia: "",
        observacion: "",
        horas: "2"
      }));
      await cargar();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function eliminar() {
    if (!porEliminar) return;
    setEliminando(true);
    try {
      await api(`/clases/${porEliminar.id}`, { token, method: "DELETE" });
      notify("Clase eliminada del registro.");
      setPorEliminar(null);
      await cargar();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setEliminando(false);
    }
  }

  function limpiarFiltros() {
    setEstado("todos");
    setInstructorFiltro("");
    setPeriodo("");
    setBusca("");
  }

  return (
    <div className="page">
      <section className="page-head">
        <div>
          <span className="eyebrow">CONTROL ACADÉMICO</span>
          <h2>Registro de clases</h2>
          <p className="muted">
            Cada clase guarda la tarifa del instructor al momento de registrarse.
          </p>
        </div>
        <div className="head-actions">
          <span className="soft-chip">
            <Icon name="reloj" size={15} /> {fmtHoras(totales.horas)} en el filtro
          </span>
        </div>
      </section>

      <form className="card form-card" onSubmit={registrar}>
        <div className="card-head">
          <div>
            <span className="eyebrow">NUEVA ACTIVIDAD</span>
            <h3>Registrar una clase</h3>
          </div>
          <span className="step-chip">01 · REGISTRO</span>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>
              Instructor <i>*</i>
            </span>
            <select
              value={form.instructor_id}
              onChange={(event) => actualizar("instructor_id", event.target.value)}
              required
              disabled={!activos.length}
            >
              <option value="" disabled>
                Selecciona un instructor
              </option>
              {activos.map((instructor) => (
                <option key={instructor.id} value={instructor.id}>
                  {instructor.nombre} · {money(instructor.tarifa_hora)}/h
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>
              Fecha <i>*</i>
            </span>
            <input
              type="date"
              value={form.fecha}
              max={hoyISO()}
              onChange={(event) => actualizar("fecha", event.target.value)}
              required
            />
          </label>

          <label className="field">
            <span>
              Materia <i>*</i>
            </span>
            <input
              value={form.materia}
              onChange={(event) => actualizar("materia", event.target.value)}
              placeholder="p. ej. Meteorología aeronáutica"
              minLength="2"
              maxLength="200"
              required
            />
          </label>

          <label className="field">
            <span>
              Horas dictadas <i>*</i>
            </span>
            <input
              type="number"
              value={form.horas}
              onChange={(event) => actualizar("horas", event.target.value)}
              min="0.5"
              max="24"
              step="0.5"
              required
            />
          </label>

          <label className="field field-full">
            <span>Observación (opcional)</span>
            <input
              value={form.observacion}
              onChange={(event) => actualizar("observacion", event.target.value)}
              placeholder="Detalle de la sesión, aula, grupo…"
              maxLength="500"
            />
          </label>
        </div>

        {formError && (
          <p className="alert alert-error" role="alert">
            <Icon name="alerta" size={16} /> {formError}
          </p>
        )}

        <div className="form-foot">
          <div className="monto-preview">
            <span>Monto calculado</span>
            <strong>{money(montoEstimado)}</strong>
            <small>
              {seleccionado
                ? `${form.horas || 0} h × ${money(seleccionado.tarifa_hora)}`
                : "Selecciona un instructor"}
            </small>
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={busy || !activos.length}
          >
            {busy ? "Guardando…" : "Guardar clase"}
            {!busy && <Icon name="flecha" size={16} />}
          </button>
        </div>

        {!activos.length && (
          <p className="form-note">
            No hay instructores activos. Activa uno desde el directorio para registrar clases.
          </p>
        )}
      </form>

      <div className="toolbar card">
        <div className="input-wrap toolbar-search">
          <Icon name="buscar" size={17} />
          <input
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar por materia o instructor…"
            aria-label="Buscar clases"
          />
        </div>

        <select
          value={instructorFiltro}
          onChange={(event) => setInstructorFiltro(event.target.value)}
          aria-label="Filtrar por instructor"
        >
          <option value="">Todos los instructores</option>
          {instructores.map((instructor) => (
            <option key={instructor.id} value={instructor.id}>
              {instructor.nombre}
            </option>
          ))}
        </select>

        <select
          value={estado}
          onChange={(event) => setEstado(event.target.value)}
          aria-label="Filtrar por estado"
        >
          <option value="todos">Todos los estados</option>
          <option value="pendiente">Pendientes</option>
          <option value="pagado">Pagadas</option>
        </select>

        <input
          type="month"
          value={periodo}
          onChange={(event) => setPeriodo(event.target.value)}
          aria-label="Filtrar por periodo"
        />

        <button type="button" className="link-btn" onClick={limpiarFiltros}>
          Limpiar
        </button>
      </div>

      {loading && <Skeleton rows={5} />}

      {!loading && error && (
        <div className="card error-state">
          <Icon name="alerta" size={24} />
          <h3>No se pudieron cargar las clases</h3>
          <p>{error}</p>
          <button type="button" className="btn btn-primary" onClick={cargar}>
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && (
        <section className="card table-card">
          <div className="card-head">
            <div>
              <span className="eyebrow">HISTORIAL DE CLASES</span>
              <h3>{filtradas.length} registros</h3>
            </div>
            <span className="table-total">
              Pendiente en el filtro: <strong>{money(totales.pendiente)}</strong>
            </span>
          </div>

          {filtradas.length === 0 ? (
            <Empty icon="clases" title="Sin clases en este filtro">
              Registra una clase o cambia los filtros para ver otros periodos.
            </Empty>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Instructor</th>
                    <th>Materia</th>
                    <th className="num">Horas</th>
                    <th className="num">Tarifa</th>
                    <th className="num">Monto</th>
                    <th>Estado</th>
                    <th aria-label="Acciones" />
                  </tr>
                </thead>
                <tbody>
                  {filtradas.map((clase) => (
                    <tr key={clase.id}>
                      <td className="nowrap">{fecha(clase.fecha)}</td>
                      <td className="strong-cell">{clase.instructor}</td>
                      <td>
                        {clase.materia}
                        {clase.observacion && (
                          <small className="cell-note">{clase.observacion}</small>
                        )}
                      </td>
                      <td className="num">{fmtHoras(clase.horas)}</td>
                      <td className="num muted-cell">{money(clase.tarifa_hora)}</td>
                      <td className="num strong-cell">{money(clase.monto)}</td>
                      <td>
                        <Badge tone={clase.estado === "pagado" ? "ok" : "pending"}>
                          {clase.estado === "pagado" ? "Pagada" : "Pendiente"}
                        </Badge>
                      </td>
                      <td className="actions-cell">
                        {clase.estado === "pendiente" ? (
                          <button
                            type="button"
                            className="icon-btn danger"
                            onClick={() => setPorEliminar(clase)}
                            aria-label={`Eliminar clase de ${clase.materia}`}
                            title="Eliminar clase"
                          >
                            <Icon name="basura" size={16} />
                          </button>
                        ) : (
                          <span className="lock-note" title="Las clases pagadas no se pueden eliminar">
                            <Icon name="escudo" size={15} />
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan="3">
                      Totales del filtro · {filtradas.length}{" "}
                      {filtradas.length === 1 ? "clase" : "clases"}
                    </td>
                    <td className="num">{fmtHoras(totales.horas)}</td>
                    <td />
                    <td className="num">{money(totales.monto)}</td>
                    <td colSpan="2" />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(porEliminar)}
        onClose={() => setPorEliminar(null)}
        onConfirm={eliminar}
        busy={eliminando}
        title="Eliminar clase"
        confirmLabel="Eliminar clase"
        message={
          porEliminar
            ? `Se eliminará la clase de "${porEliminar.materia}" del ${fecha(
                porEliminar.fecha
              )} por ${money(porEliminar.monto)}. Esta acción no se puede deshacer.`
            : ""
        }
      />
    </div>
  );
}
