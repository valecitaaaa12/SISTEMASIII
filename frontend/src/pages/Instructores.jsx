import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import Icon from "../components/Icons.jsx";
import { Avatar, Badge, Empty, Modal, Skeleton } from "../components/UI.jsx";
import { money } from "../format.js";

const VACIO = {
  nombre: "",
  email: "",
  telefono: "",
  licencia: "",
  ci: "",
  tarifa_hora: "",
  banco: "",
  cuenta: ""
};

const CAMPOS = [
  { name: "nombre", label: "Nombre completo", placeholder: "Cap. Andrea Rojas", required: true },
  { name: "email", label: "Correo electrónico", placeholder: "nombre@avior.edu.bo", type: "email" },
  { name: "telefono", label: "Teléfono / WhatsApp", placeholder: "+591 700 00000", type: "tel" },
  { name: "licencia", label: "Licencia aeronáutica", placeholder: "ATP 4521" },
  { name: "ci", label: "Carnet de identidad", placeholder: "7788990" },
  { name: "tarifa_hora", label: "Tarifa por hora (Bs)", placeholder: "120", type: "number", required: true, step: "0.01", min: "1" },
  { name: "banco", label: "Banco", placeholder: "Banco Unión" },
  { name: "cuenta", label: "Número de cuenta", placeholder: "0001234567" }
];

export default function Instructores({ token, notify }) {
  const [lista, setLista] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(VACIO);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setLista(await api("/instructores", { token }));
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

  const visibles = useMemo(() => {
    const termino = busca.trim().toLowerCase();
    return lista.filter((instructor) => {
      const coincideFiltro =
        filtro === "todos" ||
        (filtro === "activos" && instructor.activo) ||
        (filtro === "inactivos" && !instructor.activo);
      if (!coincideFiltro) return false;
      if (!termino) return true;
      return [instructor.nombre, instructor.email, instructor.licencia, instructor.ci]
        .filter(Boolean)
        .some((valor) => String(valor).toLowerCase().includes(termino));
    });
  }, [lista, busca, filtro]);

  function abrirNuevo() {
    setEditando(null);
    setForm(VACIO);
    setFormError("");
    setModal(true);
  }

  function abrirEditar(instructor) {
    setEditando(instructor);
    setForm({
      nombre: instructor.nombre || "",
      email: instructor.email || "",
      telefono: instructor.telefono || "",
      licencia: instructor.licencia || "",
      ci: instructor.ci || "",
      tarifa_hora: String(instructor.tarifa_hora ?? ""),
      banco: instructor.banco || "",
      cuenta: instructor.cuenta || ""
    });
    setFormError("");
    setModal(true);
  }

  function actualizar(campo, valor) {
    setForm((actual) => ({ ...actual, [campo]: valor }));
  }

  async function guardar(event) {
    event.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const body = { ...form, tarifa_hora: Number(form.tarifa_hora || 0) };
      if (editando) {
        await api(`/instructores/${editando.id}`, { token, method: "PUT", body });
        notify("Instructor actualizado correctamente.");
      } else {
        await api("/instructores", { token, method: "POST", body });
        notify("Instructor registrado correctamente.");
      }
      setModal(false);
      await cargar();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function alternarEstado(instructor) {
    try {
      await api(`/instructores/${instructor.id}/estado`, {
        token,
        method: "PATCH",
        body: { activo: !instructor.activo }
      });
      notify(
        instructor.activo
          ? "Instructor desactivado. Su historial se conserva."
          : "Instructor activado nuevamente."
      );
      await cargar();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div className="page">
      <section className="page-head">
        <div>
          <span className="eyebrow">DIRECTORIO ACADÉMICO</span>
          <h2>Equipo de instructores</h2>
          <p className="muted">
            Administra tarifas, datos de contacto y cuentas para el pago de horas.
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn btn-primary" onClick={abrirNuevo}>
            <Icon name="mas" size={16} />
            Nuevo instructor
          </button>
        </div>
      </section>

      <div className="toolbar card">
        <div className="input-wrap toolbar-search">
          <Icon name="buscar" size={17} />
          <input
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar por nombre, licencia, CI o correo…"
            aria-label="Buscar instructores"
          />
        </div>
        <div className="segmented" role="group" aria-label="Filtrar por estado">
          {[
            ["todos", "Todos"],
            ["activos", "Activos"],
            ["inactivos", "Inactivos"]
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={filtro === id ? "active" : ""}
              onClick={() => setFiltro(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="toolbar-count">
          {visibles.length} de {lista.length} instructores
        </span>
      </div>

      {loading && <Skeleton rows={4} />}

      {!loading && error && (
        <div className="card error-state">
          <Icon name="alerta" size={24} />
          <h3>No se pudo cargar el directorio</h3>
          <p>{error}</p>
          <button type="button" className="btn btn-primary" onClick={cargar}>
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && visibles.length === 0 && (
        <div className="card">
          <Empty
            icon="usuarios"
            title={lista.length ? "Sin resultados" : "Aún no hay instructores"}
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={abrirNuevo}>
                <Icon name="mas" size={15} /> Registrar instructor
              </button>
            }
          >
            {lista.length
              ? "Prueba con otro término de búsqueda o cambia el filtro."
              : "Registra al primer instructor para comenzar a controlar sus horas y pagos."}
          </Empty>
        </div>
      )}

      {!loading && !error && visibles.length > 0 && (
        <div className="instructor-grid">
          {visibles.map((instructor, index) => (
            <article
              className={`instructor-card ${instructor.activo ? "" : "is-inactive"}`}
              key={instructor.id}
            >
              <div className="instructor-head">
                <Avatar nombre={instructor.nombre} dark={index % 3 === 0} />
                <div className="instructor-id">
                  <h3>{instructor.nombre}</h3>
                  <span>
                    {instructor.licencia || "Instructor"}
                    {instructor.ci ? ` · CI ${instructor.ci}` : ""}
                  </span>
                </div>
                <Badge tone={instructor.activo ? "ok" : "off"}>
                  {instructor.activo ? "Activo" : "Inactivo"}
                </Badge>
              </div>

              <div className="instructor-rate">
                <span>Tarifa por hora</span>
                <strong>{money(instructor.tarifa_hora)}</strong>
              </div>

              <ul className="instructor-meta">
                <li>
                  <Icon name="correo" size={15} />
                  <span>{instructor.email || "Sin correo registrado"}</span>
                </li>
                <li>
                  <Icon name="telefono" size={15} />
                  <span>{instructor.telefono || "Sin teléfono registrado"}</span>
                </li>
                <li>
                  <Icon name="banco" size={15} />
                  <span>
                    {instructor.banco || "Sin banco"}
                    {instructor.cuenta ? ` · ${instructor.cuenta}` : ""}
                  </span>
                </li>
              </ul>

              <div className="instructor-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => abrirEditar(instructor)}
                >
                  <Icon name="editar" size={15} /> Editar
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${instructor.activo ? "btn-ghost" : "btn-soft"}`}
                  onClick={() => alternarEstado(instructor)}
                >
                  {instructor.activo ? "Desactivar" : "Activar"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title={editando ? "Editar instructor" : "Nuevo instructor"}
        subtitle="DIRECTORIO ACADÉMICO"
        wide
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setModal(false)}
              disabled={busy}
            >
              Cancelar
            </button>
            <button type="submit" form="form-instructor" className="btn btn-primary" disabled={busy}>
              {busy ? "Guardando…" : editando ? "Guardar cambios" : "Registrar instructor"}
            </button>
          </>
        }
      >
        <form id="form-instructor" className="form-grid" onSubmit={guardar}>
          {CAMPOS.map((campo) => (
            <label className={`field ${campo.name === "nombre" ? "field-full" : ""}`} key={campo.name}>
              <span>
                {campo.label}
                {campo.required && <i>*</i>}
              </span>
              <input
                name={campo.name}
                type={campo.type || "text"}
                step={campo.step}
                min={campo.min}
                value={form[campo.name]}
                placeholder={campo.placeholder}
                onChange={(event) => actualizar(campo.name, event.target.value)}
                required={campo.required}
              />
            </label>
          ))}

          <p className="form-note field-full">
            Los datos bancarios se muestran al momento de registrar el pago. El sistema
            no realiza transferencias: solo deja constancia del pago efectuado.
          </p>

          {formError && (
            <p className="alert alert-error field-full" role="alert">
              <Icon name="alerta" size={16} /> {formError}
            </p>
          )}
        </form>
      </Modal>
    </div>
  );
}
