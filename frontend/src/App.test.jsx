import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "./App.jsx";
import { horas, iniciales, money, periodoLargo } from "./format.js";

beforeEach(() => {
  localStorage.clear();
});

describe("Panel AVIOR", () => {
  it("muestra el logo y el formulario de acceso cuando no hay sesión", () => {
    render(<App />);

    expect(screen.getByText("Bienvenido de vuelta")).toBeInTheDocument();
    expect(screen.getByLabelText("Usuario")).toHaveValue("admin");
    expect(screen.getByRole("button", { name: /ingresar al panel/i })).toBeInTheDocument();
    expect(
      screen.getAllByAltText(/AVIOR Escuela de Aviación/i).length
    ).toBeGreaterThan(0);
  });

});

describe("Formato de datos", () => {
  it("formatea montos en bolivianos", () => {
    expect(money(1500)).toMatch(/1\.500/);
    expect(money("142.5")).toMatch(/142,50/);
  });

  it("formatea horas y periodos", () => {
    expect(horas(2.5)).toBe("2,5 h");
    expect(periodoLargo("2026-12")).toBe("Diciembre de 2026");
  });

  it("genera iniciales a partir del nombre", () => {
    expect(iniciales("Cap. Andrea Rojas")).toBe("AR");
    expect(iniciales("Valeria Méndez")).toBe("VM");
  });
});
