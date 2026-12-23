import type { ComboFormRow } from "./comboForm";

// Discount suggested for a combo, compared with buying its products one by one.
export const COMBO_SUGGESTED_DISCOUNT = 0.1;

// Below this share of savings the combo barely looks like a deal to the customer.
const SMALL_SAVINGS_RATIO = 0.05;

export type ComboPriceHint = "overpriced" | "small-savings" | null;

export interface ComboPricing {
  // Sum of the components at their catalog price, times quantity.
  separateTotal: number;
  // separateTotal minus the combo price. Negative when the combo costs more.
  savings: number;
  // savings as a share of separateTotal. 0 when there is no total.
  savingsRatio: number;
  // separateTotal with the suggested discount, rounded down to whole units.
  suggestedPrice: number;
  hint: ComboPriceHint;
}

export function comboPricing(
  rows: ComboFormRow[],
  // Price of the unit a row sells: the presentation's when one is chosen, else the product's.
  priceOf: (productId: string, presentationId?: string) => number | undefined,
  comboPrice: number,
): ComboPricing {
  const separateTotal = rows.reduce(
    (sum, row) =>
      sum + (priceOf(row.productId, row.presentationId) ?? 0) * row.quantity,
    0,
  );
  const savings = separateTotal - comboPrice;
  const savingsRatio = separateTotal > 0 ? savings / separateTotal : 0;
  const suggestedPrice = Math.floor(
    separateTotal * (1 - COMBO_SUGGESTED_DISCOUNT),
  );

  let hint: ComboPriceHint = null;
  if (separateTotal > 0 && comboPrice > 0) {
    if (savings < 0) hint = "overpriced";
    else if (savingsRatio < SMALL_SAVINGS_RATIO) hint = "small-savings";
  }

  return { separateTotal, savings, savingsRatio, suggestedPrice, hint };
}
