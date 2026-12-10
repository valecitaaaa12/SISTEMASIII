import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import Icon from "../components/Icons.jsx";
import Logo from "../components/Logo.jsx";
import { Badge, Skeleton } from "../components/UI.jsx";

export default function Configuracion({ token, notify, user, onLogout }) {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [diaCorte, setDiaCorte] = useState("15");
  const [correo, setCorreo] = useState(true);
  const [app, setApp] = useState(true);
  const [busy, setBusy] = useState(false);
  const [clave, setClave] = useState({ actual: "", nueva: "", repetir: "" });
  const [claveError, setClaveError] = useState("");
  const [claveBusy, setClaveBusy] = useState(false);
  const [salud, setSalud] = useState(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const datos = await api("/configuracion", { token });
      setConfig(datos);
      setDiaCorte(String(datos.dia_corte));
      setCorreo(Boolean(datos.notificar_correo));
      setApp(Boolean(datos.notificar_app));
    } catch (err) {
      setError(err.message);
      if (err.status !== 401) notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [token, notify]);

  useEffect(() => {
    cargar();
    api("/health")
      .then(setSalud)
      .catch(() => setSalud({ status: "error", database: "down" }));
  }, [cargar]);

  async function guardar(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const datos = await api("/configuracion", {
        token,
        method: "PUT",
        body: {
          dia_corte: Number(diaCorte),
          notificar_correo: correo,
          notificar_app: app
        }
      });
      setConfig(datos);
      notify("Preferencias guardadas correctamente.");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function cambiarClave(event) {
    event.preventDefault();
    setClaveError("");
    if (clave.nueva !== clave.repetir) {
      setClaveError("La nueva contraseña y su repetición no coinciden.");
      return;
    }
    if (clave.nueva.length < 8) {
      setClaveError("La nueva contraseña debe tener al menos 8 caracteres.");
      return;
    }
    setClaveBusy(true);
    try {
      await api("/auth/password", {
        token,
        method: "POST",
        body: { actual: clave.actual, nueva: clave.nueva }
      });
      setClave({ actual: "", nueva: "", repetir: "" });
      notify("Contraseña actualizada. Úsala en tu próximo inicio de sesión.");
    } catch (err) {
      setClaveError(err.message);
    } finally {
      setClaveBusy(false);
    }
  }

  return (
    <div className="page">
      <section className="page-head">
        <div>
          <span className="eyebrow">PREFERENCIAS DEL SISTEMA</span>
          <h2>Configuración</h2>
          <p className="muted">
            Define el calendario de pagos, los avisos y la seguridad de tu cuenta.
          </p>
        </div>
      </section>

      {loading && <Skeleton rows={3} />}

      {!loading && error && (
        <div className="card error-state">
          <Icon name="alerta" size={24} />
          <h3>No se pudo cargar la configuración</h3>
          <p>{error}</p>
          <button type="button" className="btn btn-primary" onClick={cargar}>
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="settings-grid">
          <form className="card settings-card" onSubmit={guardar}>
            <div className="card-head">
              <div>
                <span className="eyebrow">PERIODO DE PAGO</span>
                <h3>Calendario de corte</h3>
              </div>
              <span className="settings-icon">
                <Icon name="calendario" size={20} />
              </span>
            </div>

            <p className="muted">
              El panel calcula el próximo corte con este día. Se usa como referencia para
              organizar los pagos del mes.
            </p>

            <label className="field">
              <span>Día del corte</span>
              <select value={diaCorte} onChange={(event) => setDiaCorte(event.target.value)}>
                {Array.from({ length: 28 }, (_, index) => index + 1).map((dia) => (
                  <option key={dia} value={dia}>
                    Día {dia} de cada mes
                  </option>
                ))}
              </select>
            </label>

            <div className="divider" />

            <span className="eyebrow">NOTIFICACIONES</span>

            <label className="toggle-row">
              <span>
                <strong>Avisos por correo</strong>
                <small>Recordatorios administrativos del ciclo de pagos</small>
              </span>
              <input
                type="checkbox"
                checked={correo}
                onChange={(event) => setCorreo(event.target.checked)}
              />
            </label>

            <label className="toggle-row">
              <span>
                <strong>Avisos dentro del panel</strong>
                <small>Alertas y confirmaciones en la aplicación</small>
              </span>
              <input
                type="checkbox"
                checked={app}
                onChange={(event) => setApp(event.target.checked)}
              />
            </label>

            <div className="settings-actions">
              <span className="muted small">
                Última actualización:{" "}
                {config?.actualizado_en
                  ? new Date(config.actualizado_en).toLocaleString("es-BO")
                  : "—"}
              </span>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? "Guardando…" : "Guardar preferencias"}
              </button>
            </div>
          </form>

          <aside className="stack">
            <section className="card brand-card">
              <Logo />
              <span className="eyebrow">SISTEMA INTERNO</span>
              <h3>Control de pagos a instructores</h3>
              <p>
                Horas de instrucción, tarifas, pagos y comprobantes de AVIOR CORPORATION
                S.R.L.
              </p>
              <div className="brand-meta">
                <div>
                  <span>Versión</span>
                  <strong>1.0.0</strong>
                </div>
                <div>
                  <span>API</span>
                  <Badge tone={salud?.status === "ok" ? "ok" : "off"}>
                    {salud?.status === "ok" ? "Operativa" : "Sin conexión"}
                  </Badge>
                </div>
                <div>
                  <span>Base de datos</span>
                  <Badge tone={salud?.database === "ok" ? "ok" : "off"}>
                    {salud?.database === "ok" ? "Conectada" : "Revisar"}
                  </Badge>
                </div>
              </div>
              <div className="brand-tags">
                <span>React</span>
                <span>Node.js</span>
                <span>PostgreSQL</span>
                <span>Docker</span>
                <span>OCI</span>
              </div>
            </section>

            <section className="card user-panel">
              <div className="card-head">
                <div>
                  <span className="eyebrow">CUENTA</span>
                  <h3>{user?.nombre || "Administración"}</h3>
                </div>
                <span className="avatar avatar-md avatar-dark">
                  {String(user?.nombre || "A").charAt(0).toUpperCase()}
                </span>
              </div>
              <dl className="user-meta">
                <div>
                  <dt>Usuario</dt>
                  <dd>{user?.username || "admin"}</dd>
                </div>
                <div>
                  <dt>Rol</dt>
                  <dd>Administrador</dd>
                </div>
                <div>
                  <dt>Acceso</dt>
                  <dd>Panel completo</dd>
                </div>
              </dl>
              <button type="button" className="btn btn-outline btn-block" onClick={onLogout}>
                <Icon name="salir" size={16} /> Cerrar sesión
              </button>
            </section>
          </aside>

          <form className="card settings-card" onSubmit={cambiarClave}>
            <div className="card-head">
              <div>
                <span className="eyebrow">SEGURIDAD</span>
                <h3>Cambiar contraseña</h3>
              </div>
              <span className="settings-icon">
                <Icon name="escudo" size={20} />
              </span>
            </div>

            <p className="muted">
              Usa una contraseña de al menos 8 caracteres que no compartas con nadie.
            </p>

            <div className="form-grid">
              <label className="field field-full">
                <span>Contraseña actual</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={clave.actual}
                  onChange={(event) =>
                    setClave((actual) => ({ ...actual, actual: event.target.value }))
                  }
                  required
                />
              </label>
              <label className="field">
                <span>Nueva contraseña</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={clave.nueva}
                  onChange={(event) =>
                    setClave((actual) => ({ ...actual, nueva: event.target.value }))
                  }
                  minLength="8"
                  required
                />
              </label>
              <label className="field">
                <span>Repetir nueva contraseña</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={clave.repetir}
                  onChange={(event) =>
                    setClave((actual) => ({ ...actual, repetir: event.target.value }))
                  }
                  minLength="8"
                  required
                />
              </label>
            </div>

            {claveError && (
              <p className="alert alert-error" role="alert">
                <Icon name="alerta" size={16} /> {claveError}
              </p>
            )}

            <div className="settings-actions">
              <span className="muted small">
                La sesión actual seguirá activa después del cambio.
              </span>
              <button type="submit" className="btn btn-dark" disabled={claveBusy}>
                {claveBusy ? "Actualizando…" : "Actualizar contraseña"}
              </button>
            </div>
          </form>

          <section className="card about-card">
            <div>
              <span className="eyebrow">DESPLIEGUE</span>
              <h3>Automatización del proyecto</h3>
              <p>
                Imágenes Docker publicadas en Docker Hub y desplegadas en Oracle Cloud
                Infrastructure mediante GitHub Actions, con ramas <code>dev</code> y{" "}
                <code>main</code>.
              </p>
            </div>
            <ul className="about-list">
              <li>
                <Icon name="check" size={15} /> Pruebas automatizadas en cada push
              </li>
              <li>
                <Icon name="check" size={15} /> Build y publicación en Docker Hub
              </li>
              <li>
                <Icon name="check" size={15} /> Despliegue con Docker Compose en OCI
              </li>
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
