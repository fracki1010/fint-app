import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { OrderDetailPanel } from "./OrderDetailPanel";

const role = { current: "admin" as "admin" | "ventas" | "sucursal" };

const branchOrder = {
  _id: "o-1",
  orderNumber: "VTA-000028",
  salesStatus: "Confirmada",
  paymentStatus: "Pendiente",
  deliveryStatus: "Pendiente",
  location: "loc-sucursal",
  items: [],
  totalAmount: 0,
  createdAt: "2026-12-18T18:46:23Z",
  client: null,
};

vi.mock("@features/auth/hooks/useAuth", () => ({
  useAuth: () => ({ user: { role: role.current } }),
}));
vi.mock("@features/notifications/components/AppToast", () => ({
  useAppToast: () => ({ showToast: vi.fn() }),
}));
vi.mock("@features/sales/hooks/useOrders", () => ({
  useOrders: () => ({
    updateOrder: vi.fn(),
    isUpdating: false,
    editOrderLines: vi.fn(),
    isEditingLines: false,
  }),
  useOrderDetail: () => ({
    order: branchOrder,
    movements: [],
    loading: false,
    error: null,
    refetch: vi.fn(),
  }),
}));
vi.mock("@features/vouchers/hooks/useVouchers", () => ({
  useVouchers: () => ({ vouchers: [], loading: false, refetch: vi.fn() }),
  useGenerateVouchers: () => ({ generateVouchers: vi.fn(), isGenerating: false }),
}));
vi.mock("@features/sales/hooks/useSalesReturns", () => ({
  useSalesReturns: () => ({ returns: [] }),
  useCreateSalesReturn: () => ({ createReturn: vi.fn(), isCreating: false }),
}));
vi.mock("@features/products/hooks/useProducts", () => ({
  useProducts: () => ({ products: [] }),
}));
vi.mock("@features/locations/hooks/useLocations", () => ({
  useLocations: () => ({
    data: [{ _id: "loc-sucursal", name: "ALVARO", kind: "sucursal" }],
  }),
}));
vi.mock("@features/vouchers/components/VoucherList", () => ({ VoucherList: () => null }));
vi.mock("@features/vouchers/components/VoucherActions", () => ({ VoucherActions: () => null }));
vi.mock("@features/sales/components/SalesReturnDrawer", () => ({ SalesReturnDrawer: () => null }));
vi.mock("@features/sales/components/OrderLinesEditDrawer", () => ({ OrderLinesEditDrawer: () => null }));

const settings = { currency: "USD" } as any;
const renderPanel = (props: { hidePayment?: boolean } = {}) =>
  render(
    <OrderDetailPanel
      orderId="o-1"
      currency="USD"
      settings={settings}
      isDesktop={false}
      onBack={vi.fn()}
      {...props}
    />,
  );

describe("OrderDetailPanel sucursal sales", () => {
  beforeEach(() => {
    role.current = "admin";
  });

  it("offers payment to admin on a sucursal sale", () => {
    renderPanel();
    expect(screen.getByRole("button", { name: /registrar cobro/i })).toBeTruthy();
  });

  it("offers payment to ventas on a sucursal sale", () => {
    role.current = "ventas";
    renderPanel();
    expect(screen.getByRole("button", { name: /registrar cobro/i })).toBeTruthy();
  });

  it("keeps payment hidden for sucursal users", () => {
    role.current = "sucursal";
    renderPanel({ hidePayment: true });
    expect(screen.queryByRole("button", { name: /registrar cobro/i })).toBeNull();
  });
});
