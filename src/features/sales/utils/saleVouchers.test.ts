import { describe, it, expect } from "vitest";
import { voucherTypesForSale } from "./saleVouchers";

describe("voucherTypesForSale", () => {
  it("sends nothing to Consumidor Final unless a receipt is chosen", () => {
    expect(
      voucherTypesForSale({
        isGenericClient: true,
        genericReceipt: false,
        selectedTypes: ["invoice", "delivery_note"],
      }),
    ).toEqual([]);
  });

  it("sends only a receipt to Consumidor Final when chosen, never an invoice", () => {
    expect(
      voucherTypesForSale({
        isGenericClient: true,
        genericReceipt: true,
        selectedTypes: ["invoice"],
      }),
    ).toEqual(["receipt"]);
  });

  it("keeps the selected types for any other client", () => {
    expect(
      voucherTypesForSale({
        isGenericClient: false,
        genericReceipt: false,
        selectedTypes: ["invoice", "receipt"],
      }),
    ).toEqual(["invoice", "receipt"]);
  });
});
