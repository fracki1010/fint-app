// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const mockNavigate = vi.fn();

vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("@shared/hooks/usePlanFeatures", () => ({
  usePlanFeatures: vi.fn(),
}));

import { usePlanFeatures } from "@shared/hooks/usePlanFeatures";

import UpgradeRequired from "./UpgradeRequired";

describe("UpgradeRequired", () => {
  it("shows complement CTA for feature that needs a complement", () => {
    (usePlanFeatures as any).mockReturnValue({
      plan: "app_base",
      features: [
        "client_account",
        "supplier_account",
        "quotes",
        "banking",
        "financial_center",
      ],
    });

    render(<UpgradeRequired feature="team_management" />);

    expect(screen.getByText("Función no disponible")).toBeTruthy();
    expect(
      screen.getByText(
        "Esta función viene con el complemento Equipo de hasta 10 usuarios.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Equipo de hasta 10 usuarios")).toBeTruthy();
    expect(
      screen.getByText(/Activar Equipo de hasta 10 usuarios/),
    ).toBeTruthy();
  });

  it("shows App base CTA for feature included in the app base", () => {
    (usePlanFeatures as any).mockReturnValue({
      plan: "app_base",
      features: [
        "client_account",
        "supplier_account",
        "quotes",
        "banking",
        "financial_center",
      ],
    });

    render(<UpgradeRequired feature="client_account" />);

    expect(screen.getByText("Disponible en la app base")).toBeTruthy();
    expect(screen.getByText("App base")).toBeTruthy();
    expect(screen.getByText(/Ver complementos/)).toBeTruthy();
  });

  it("names the Proveedores y Compras complement for supplier_account", () => {
    (usePlanFeatures as any).mockReturnValue({
      plan: "app_base",
      features: [],
    });

    render(<UpgradeRequired feature="supplier_account" />);

    expect(screen.getByText("Proveedores y Compras")).toBeTruthy();
    expect(screen.getByText(/Activar Proveedores y Compras/)).toBeTruthy();
    expect(screen.queryByText("Disponible en la app base")).toBeNull();
  });

  it("renders benefits list", () => {
    (usePlanFeatures as any).mockReturnValue({
      plan: "app_base",
      features: [],
    });

    render(<UpgradeRequired feature="api_access" />);

    expect(screen.getByText("Acceso a API")).toBeTruthy();
    expect(screen.queryByText("Soporte prioritario")).toBeNull();
    expect(screen.queryByText("Actualizaciones automáticas")).toBeNull();
  });

  it("navigates to company page on CTA click", () => {
    mockNavigate.mockClear();

    (usePlanFeatures as any).mockReturnValue({
      plan: "app_base",
      features: [],
    });

    render(<UpgradeRequired feature="recipes" />);

    const ctaButton = screen.getByText(/Activar Módulo de Producción/);

    fireEvent.click(ctaButton);

    expect(mockNavigate).toHaveBeenCalledWith("/admin/company");
  });
});
