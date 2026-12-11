import type { VoucherType } from "@features/vouchers/types/voucher";

// Consumidor Final gets a receipt or nothing, never an invoice; any other client keeps the chosen types.
export function voucherTypesForSale({
  isGenericClient,
  genericReceipt,
  selectedTypes,
}: {
  isGenericClient: boolean;
  genericReceipt: boolean;
  selectedTypes: VoucherType[];
}): VoucherType[] {
  if (isGenericClient) return genericReceipt ? ["receipt"] : [];

  return selectedTypes;
}
