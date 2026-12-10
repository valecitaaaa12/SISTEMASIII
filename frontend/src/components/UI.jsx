import { useEffect } from "react";
import Icon from "./Icons.jsx";
import { iniciales } from "../format.js";

export function Modal({ open, onClose, title, subtitle, children, footer, wide = false }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("no-scroll");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("no-scroll");
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`modal ${wide ? "modal-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="modal-head">
          <div>
            {subtitle && <span className="eyebrow">{subtitle}</span>}
            <h3>{title}</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <Icon name="equis" />
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirmar",
  busy = false
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle="CONFIRMACIÓN"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? "Procesando…" : confirmLabel}
          </button>
        </>
      }
    >
      <div className="confirm-body">
        <div className="confirm-icon">
          <Icon name="alerta" size={22} />
        </div>
        <p>{message}</p>
      </div>
    </Modal>
  );
}

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, 4200);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;
  return (
    <div className={`toast toast-${toast.tone || "success"}`} role="status">
      <span className="toast-icon">
        <Icon name={toast.tone === "error" ? "alerta" : "check"} size={17} />
      </span>
      <p>{toast.message}</p>
      <button type="button" onClick={onClose} aria-label="Cerrar aviso">
        <Icon name="equis" size={15} />
      </button>
    </div>
  );
}

export function Badge({ tone = "neutro", children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Avatar({ nombre, dark = false, size = "md" }) {
  return (
    <span className={`avatar avatar-${size} ${dark ? "avatar-dark" : ""}`} aria-hidden="true">
      {iniciales(nombre)}
    </span>
  );
}

export function Empty({ title, children, action, icon = "avion" }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} size={26} />
      </span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function StatCard({ label, value, detail, icon, tone = "brand" }) {
  return (
    <article className={`stat stat-${tone}`}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon">
          <Icon name={icon} size={18} />
        </span>
      </div>
      <strong className="stat-value">{value}</strong>
      <span className="stat-detail">{detail}</span>
    </article>
  );
}

export function Spinner({ label = "Cargando información…" }) {
  return (
    <div className="loading" role="status">
      <span className="spinner" />
      <span>{label}</span>
    </div>
  );
}

export function Skeleton({ rows = 4 }) {
  return (
    <div className="skeleton-list" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div className="skeleton-row" key={index}>
          <span className="skeleton skeleton-circle" />
          <span className="skeleton skeleton-line" />
          <span className="skeleton skeleton-amount" />
        </div>
      ))}
    </div>
  );
}
