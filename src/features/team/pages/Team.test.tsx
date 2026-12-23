import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemberPanel } from "./Team";
import type { TeamMember } from "@shared/types";

vi.mock("@features/locations/hooks/useLocations", () => ({
  useLocations: () => ({
    data: [
      { _id: "loc-centro", name: "Centro", kind: "sucursal" },
      { _id: "loc-norte", name: "Norte", kind: "sucursal" },
    ],
  }),
}));

vi.mock("@features/products/hooks/useProducts", () => ({
  useProducts: () => ({ products: [] }),
}));

const sucursalMember = {
  _id: "member-1",
  fullName: "Ana Pérez",
  email: "ana@example.com",
  role: "sucursal",
  location: "loc-centro",
  commissionPercent: 0,
  productCommissions: [],
  isActive: true,
} as unknown as TeamMember;

describe("MemberPanel edit (KAN-13)", () => {
  let onSaveEdit: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    onSaveEdit = vi.fn().mockResolvedValue(undefined);
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  it("sends the newly chosen sucursal when editing a sucursal member", async () => {
    render(
      <MemberPanel
        member={sucursalMember}
        drawerMode="edit"
        onClose={() => {}}
        onSetMode={() => {}}
        onSaveEdit={onSaveEdit}
        onDeactivate={async () => {}}
        saving={false}
        deactivating={false}
      />,
    );

    const select = await screen.findByDisplayValue("Centro");
    fireEvent.change(select, { target: { value: "loc-norte" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(onSaveEdit).toHaveBeenCalledTimes(1));
    expect(onSaveEdit).toHaveBeenCalledWith(
      expect.objectContaining({ locationId: "loc-norte" }),
    );
  });
});
