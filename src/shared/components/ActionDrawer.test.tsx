// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { ActionDrawer } from "./ActionDrawer";

describe("ActionDrawer", () => {
  it("renders a labelled dialog with its title and content", () => {
    render(
      <ActionDrawer
        busy={false}
        busyText="Guardando"
        title="Nuevo lugar"
        onClose={vi.fn()}
      >
        <p>contenido</p>
      </ActionDrawer>,
    );

    const dialog = screen.getByRole("dialog", { name: "Nuevo lugar" });
    expect(dialog).toBeTruthy();
    expect(screen.getByText("contenido")).toBeTruthy();
  });

  it("closes on the X button and on Escape", () => {
    const onClose = vi.fn();
    render(
      <ActionDrawer
        busy={false}
        busyText="Guardando"
        title="Nuevo lugar"
        onClose={onClose}
      >
        <p>contenido</p>
      </ActionDrawer>,
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Cerrar" })[0]);
    fireEvent.keyDown(window, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("shows the busy overlay while saving", () => {
    render(
      <ActionDrawer
        busy
        busyText="Creando combo..."
        title="Nuevo combo"
        onClose={vi.fn()}
      >
        <p>contenido</p>
      </ActionDrawer>,
    );

    expect(screen.getByRole("status").textContent).toContain(
      "Creando combo...",
    );
  });
});
