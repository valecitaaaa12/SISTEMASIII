import { useCallback, useEffect, useState } from "react";
import { api, setUnauthorizedHandler } from "./api.js";
import Logo from "./components/Logo.jsx";
import Icon from "./components/Icons.jsx";
import { Avatar, Toast } from "./components/UI.jsx";
import { fechaLarga, hoyISO } from "./format.js";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Instructores from "./pages/Instructores.jsx";
import Clases from "./pages/Clases.jsx";
import Pagos from "./pages/Pagos.jsx";
import Reportes from "./pages/Reportes.jsx";
import Configuracion from "./pages/Configuracion.jsx";

const NAV = [
  { id: "resumen", label: "Resumen", icon: "panel" },
  { id: "instructores", label: "Instructores", icon: "usuarios" },
  { id: "clases", label: "Registro de clases", icon: "clases" },
  { id: "pagos", label: "Pagos", icon: "pagos" },
  { id: "reportes", label: "Reportes", icon: "reportes" },
  { id: "configuracion", label: "Configuración", icon: "ajustes" }
];

const TITULOS = {
  resumen: { title: "Resumen general", crumb: "Panel de control" },
  instructores: { title: "Instructores", crumb: "Directorio académico" },
  clases: { title: "Registro de clases", crumb: "Horas de instrucción" },
  pagos: { title: "Pagos", crumb: "Ciclo de pagos" },
  reportes: { title: "Reportes", crumb: "Análisis mensual" },
  configuracion: { title: "Configuración", crumb: "Preferencias del sistema" }
};

function leerSesion() {
  try {
    const data = JSON.parse(localStorage.getItem("avior-session") || "null");
    return data?.token ? data : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] = useState(leerSesion);
  const [page, setPage] = useState("resumen");
  const [toast, setToast] = useState(null);
  const [expired, setExpired] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  const notify = useCallback((message, tone = "success") => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("avior-session");
    setSession(null);
    setPage("resumen");
    setNavOpen(false);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      setExpired(true);
    });
  }, [logout]);

  async function login(username, password) {
    const data = await api("/auth/login", {
      method: "POST",
      body: { username, password }
    });
    const nueva = { token: data.token, user: data.user };
    localStorage.setItem("avior-session", JSON.stringify(nueva));
    setExpired(false);
    setSession(nueva);
  }

  function navegar(destino) {
    setPage(destino);
    setNavOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!session) {
    return (
      <Login
        onLogin={login}
        notice={expired ? "Tu sesión expiró. Ingresa nuevamente para continuar." : ""}
      />
    );
  }

  const { token, user } = session;

  return (
    <div className={`app ${navOpen ? "nav-open" : ""}`}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Logo plate />
          <button
            type="button"
            className="icon-btn sidebar-close"
            onClick={() => setNavOpen(false)}
            aria-label="Cerrar menú"
          >
            <Icon name="equis" />
          </button>
        </div>

        <span className="sidebar-label">MENÚ PRINCIPAL</span>
        <nav className="sidebar-nav">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${page === item.id ? "active" : ""}`}
              onClick={() => navegar(item.id)}
            >
              <span className="nav-icon">
                <Icon name={item.icon} size={18} />
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="sidebar-note">
            <span className="sidebar-note-mark">A</span>
            <div>
              <strong>Control de pagos</strong>
              <span>Horas · tarifas · recibos</span>
            </div>
          </div>
          <div className="user-card">
            <Avatar nombre={user?.nombre || "Administración"} />
            <div className="user-card-info">
              <strong>{user?.nombre || "Administración"}</strong>
              <span>Administrador · AVIOR</span>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={logout}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <Icon name="salir" size={17} />
            </button>
          </div>
          <span className="sidebar-version">AVIOR · v1.0.0 · OCI</span>
        </div>
      </aside>

      {navOpen && (
        <button
          type="button"
          className="nav-scrim"
          onClick={() => setNavOpen(false)}
          aria-label="Cerrar menú"
        />
      )}

      <div className="main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn menu-btn"
            onClick={() => setNavOpen(true)}
            aria-label="Abrir menú"
          >
            <Icon name="menu" size={20} />
          </button>
          <div className="topbar-title">
            <span className="crumb">
              AVIOR <i>/</i> {TITULOS[page].crumb}
            </span>
            <h1>{TITULOS[page].title}</h1>
          </div>
          <div className="topbar-actions">
            <span className="date-pill">
              <Icon name="calendario" size={15} />
              {fechaLarga(hoyISO())}
            </span>
            <span className="topbar-user">
              <Avatar nombre={user?.nombre || "A"} size="sm" />
              <span>{user?.nombre || "Administración"}</span>
            </span>
          </div>
        </header>

        <main className="content">
          {page === "resumen" && (
            <Dashboard
              token={token}
              userName={user?.nombre}
              onNavigate={navegar}
              notify={notify}
            />
          )}
          {page === "instructores" && <Instructores token={token} notify={notify} />}
          {page === "clases" && <Clases token={token} notify={notify} />}
          {page === "pagos" && <Pagos token={token} notify={notify} />}
          {page === "reportes" && <Reportes token={token} notify={notify} />}
          {page === "configuracion" && (
            <Configuracion
              token={token}
              notify={notify}
              user={user}
              onLogout={logout}
            />
          )}
        </main>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
