export default function Logo({ variant = "full", className = "", plate = false }) {
  const src =
    variant === "mark"
      ? "/imagenes/isotipo-avior.png"
      : "/imagenes/LogoPrincipalAVIOR.png";

  const image = (
    <img
      className={`logo logo-${variant} ${className}`.trim()}
      src={src}
      alt="AVIOR Escuela de Aviación S.R.L."
      draggable="false"
    />
  );

  if (!plate) return image;
  return <span className="logo-plate">{image}</span>;
}
