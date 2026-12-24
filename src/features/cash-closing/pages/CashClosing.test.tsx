import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import CashClosingPage from "./CashClosing";

const closings = [
  {
    _id: "c-open",
    closingNumber: "CJ-000002",
    status: "open",
    openedAt: "2026-12-24T10:00:00Z",
    closedAt: null,
    totalSales: 0,
    discrepancyTotal: 0,
  },
  {
    _id: "c-closed",
    closingNumber: "CJ-000001",
    status: "closed",
    openedAt: "2026-12-23T10:00:00Z",
    closedAt: "2026-12-23T20:00:00Z",
    totalSales: 1500,
    discrepancyTotal: 0,
  },
];

vi.mock("@features/notifications/components/AppToast", () => ({
  useAppToast: () => ({ showToast: vi.fn() }),
}));

vi.mock("../hooks/useCashClosing", () => ({
  useCurrentClosing: () => ({
    closing: null,
    hasOpenClosing: false,
    loading: false,
    refetch: vi.fn(),
  }),
  useClosings: () => ({
    closings,
    loading: false,
    refetch: vi.fn(),
  }),
  useOpenClosing: () => ({ openClosing: vi.fn(), isOpening: false }),
  useCloseClosing: () => ({ closeClosing: vi.fn(), isClosing: false }),
  useZReport: () => ({ report: null, loading: false }),
  useOpenClosingPreview: () => ({
    preview: null,
    loading: false,
    refetch: vi.fn(),
  }),
}));

vi.mock("../components/OpenClosingModal", () => ({
  OpenClosingModal: () => null,
}));
vi.mock("../components/CloseClosingModal", () => ({
  CloseClosingModal: () => null,
}));
vi.mock("../components/ZReportView", () => ({ ZReportView: () => null }));

describe("CashClosingPage history", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renders one mobile card per closing", () => {
    render(<CashClosingPage />);
    const list = screen.getByRole("list", { name: "Historial de cierres" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(2);
  });

  it("offers the report only for the closed closing", () => {
    render(<CashClosingPage />);
    const list = screen.getByRole("list", { name: "Historial de cierres" });
    const [openCard, closedCard] = within(list).getAllByRole("listitem");
    expect(
      within(openCard).queryByRole("button", { name: /ver reporte/i }),
    ).toBeNull();
    expect(
      within(closedCard).getByRole("button", { name: /ver reporte/i }),
    ).toBeTruthy();
  });

  it("keeps the desktop table hidden below the lg breakpoint", () => {
    render(<CashClosingPage />);
    const table = screen.getByRole("table");
    expect(table.parentElement?.className).toContain("hidden");
    expect(table.parentElement?.className).toContain("lg:block");
  });
});
