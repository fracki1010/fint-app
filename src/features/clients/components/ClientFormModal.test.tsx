/**
 * @fileoverview Only the name is required in the client form; mail is optional but must be valid when typed.
 */

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { ClientFormModal, ClientFormState, emptyForm } from "./ClientFormModal";

vi.mock("@shared/hooks/usePlanFeatures", () => ({
  usePlanFeatures: () => ({ hasFeature: () => true }),
}));

function renderForm(form: ClientFormState) {
  const onSubmit = vi.fn();
  const onChange = vi.fn();

  render(
    <ClientFormModal
      formData={form}
      isDesktop={false}
      mode="create"
      submitting={false}
      onChange={onChange}
      onClose={vi.fn()}
      onSubmit={onSubmit}
    />,
  );

  return { onSubmit, onChange };
}

describe("ClientFormModal", () => {
  it("submits with only a name", () => {
    const { onSubmit } = renderForm({ ...emptyForm, name: "Solo nombre" });

    fireEvent.click(screen.getByRole("button", { name: "Crear cliente" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("blocks the submit when the name is empty", () => {
    const { onSubmit } = renderForm({ ...emptyForm, phone: "3511234567" });

    fireEvent.click(screen.getByRole("button", { name: "Crear cliente" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("El nombre es obligatorio")).toBeInTheDocument();
  });

  it("accepts an empty mail", () => {
    const { onSubmit } = renderForm({
      ...emptyForm,
      name: "Sin mail",
      email: "",
    });

    fireEvent.click(screen.getByRole("button", { name: "Crear cliente" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("refuses a malformed mail when one is typed", () => {
    const { onSubmit } = renderForm({
      ...emptyForm,
      name: "Mail malo",
      email: "juan@",
    });

    fireEvent.click(screen.getByRole("button", { name: "Crear cliente" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Email inválido")).toBeInTheDocument();
  });

  it("does not ask for phone, CUIT/DNI or IVA condition as required", () => {
    renderForm({ ...emptyForm, name: "Nombre" });

    expect(screen.getByText("Teléfono (opcional)")).toBeInTheDocument();
    expect(screen.getByText("CUIT / DNI (opcional)")).toBeInTheDocument();
    expect(screen.getByText("Condición de IVA (opcional)")).toBeInTheDocument();
  });
});
