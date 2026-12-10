import { useState } from "react";
import Logo from "../components/Logo.jsx";
import Icon from "../components/Icons.jsx";

export default function Login({ onLogin, notice }) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onLogin(username.trim(), password);
    } catch (err) {
      setError(err.message || "No se pudo iniciar sesión.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <section className="login-hero">
        <div className="hero-lines" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>

        <header className="hero-top">
          <Logo plate />
          <span className="hero-chip">GESTIÓN INTERNA · 2026</span>
        </header>

        <div className="hero-copy">
          <span className="eyebrow eyebrow-light">CONTROL DE PAGOS A INSTRUCTORES</span>
          <h1>
            El control claro
            <br />
            también impulsa
            <br />
            <em>el vuelo.</em>
          </h1>
          <p>
            Horas de instrucción, tarifas y pagos de todo el equipo académico,
            ordenados en un solo panel.
          </p>
        </div>

        <footer className="hero-foot">
          <div>
            <strong>01</strong>
            <span>Horas y tarifas bajo control</span>
          </div>
          <div>
            <strong>02</strong>
            <span>Pagos agrupados por instructor</span>
          </div>
          <div>
            <strong>03</strong>
            <span>Reportes listos para imprimir</span>
          </div>
        </footer>
      </section>

      <section className="login-panel">
        <div className="login-brand">
          <Logo />
          <span>AVIOR CORPORATION S.R.L.</span>
        </div>

        <div className="login-form-wrap">
          <span className="eyebrow">PANEL ADMINISTRATIVO</span>
          <h2>Bienvenido de vuelta</h2>
          <p className="muted">Ingresa tus credenciales para continuar.</p>

          {notice && (
            <p className="alert alert-error" role="status">
              <Icon name="alerta" size={16} /> {notice}
            </p>
          )}

          <form className="login-form" onSubmit={submit}>
            <label className="field">
              <span>Usuario</span>
              <div className="input-wrap">
                <Icon name="usuarios" size={17} />
                <input
                  name="username"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="admin"
                  required
                />
              </div>
            </label>

            <label className="field">
              <span>Contraseña</span>
              <div className="input-wrap">
                <Icon name="escudo" size={17} />
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
            </label>

            {error && (
              <p className="alert alert-error" role="alert">
                <Icon name="alerta" size={16} /> {error}
              </p>
            )}

            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? "Ingresando…" : "Ingresar al panel"}
              {!busy && <Icon name="flecha" size={17} />}
            </button>
          </form>

          <p className="login-help">
            ¿Problemas de acceso? Contacta a la administración de AVIOR para
            restablecer tu contraseña.
          </p>
        </div>

        <footer className="login-foot">
          <span>AVIOR CORPORATION S.R.L.</span>
          <span>Sucre · Bolivia</span>
        </footer>
      </section>
    </main>
  );
}
