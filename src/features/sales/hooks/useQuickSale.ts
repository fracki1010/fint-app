import type { PaymentSplit } from "@features/sales/components/PaymentSummary";

import { useState, useCallback, useMemo } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import {
  Product,
  Presentation,
  QuickSaleItem,
  PriceTier,
  CreditStatus,
  Combo,
} from "@shared/types";
import api from "@shared/api/axios";
import { useSettings } from "@features/settings/hooks/useSettings";
import {
  canAddProductToCart,
  validateCartStock,
  type PlaceStock,
} from "@features/products/utils/stock";
import { resolveProductPrice } from "@features/products/utils/priceResolver";
import { comboAsProduct } from "@features/combos/utils/comboCart";

interface UseQuickSaleOptions {
  clientId: string;
  priceTier?: PriceTier;
  checkCreditLimit?: boolean;
  // Sucursal: sold at our catalog price, no tax, payment recorded later by the owner.
  sucursalSale?: boolean;
  // Admin only: the place whose stock the sale takes. "" is the central deposit.
  salePlaceId?: string;
  // Admin only: the member recorded as the seller. Omitted keeps the logged-in user.
  sellerId?: string;
  // Stock of the place the sale takes from. Omitted uses the company total.
  placeStock?: PlaceStock;
}

interface BuildQuickSalePayloadOptions {
  clientId: string;
  items: QuickSaleItem[];
  total: number;
  splits: PaymentSplit[];
  priceTier?: PriceTier;
  salesStatus?: "Pendiente" | "Confirmada" | "Cancelada";
  deliveryStatus?: "Pendiente" | "Preparando" | "Entregada";
  location?: string;
  seller?: string;
}

export function buildQuickSalePayload({
  clientId,
  items,
  total,
  splits,
  priceTier = "retail",
  salesStatus = "Confirmada",
  deliveryStatus = "Entregada",
  location,
  seller,
}: BuildQuickSalePayloadOptions) {
  const primaryMethod = splits[0]?.method || "cash";
  const totalCash = splits
    .filter((s) => s.method === "cash")
    .reduce((sum, s) => sum + ((s.received ?? s.amount) || 0), 0);

  return {
    client: clientId,
    items: items.map((item) => {
      if (item.combo) {
        return {
          product: item.combo.name,
          comboId: item.combo._id,
          quantity: item.quantity,
          price: item.combo.price,
        };
      }

      return {
        product: item.product.name,
        productId: item.product._id,
        quantity: item.quantity,
        // Use presentation price scaled by tier, or resolve product tier price
        price: item.presentation?.price
          ? item.presentation.price *
            (resolveProductPrice(item.product, "retail") > 0
              ? resolveProductPrice(item.product, item.priceTier || priceTier) /
                resolveProductPrice(item.product, "retail")
              : 1)
          : resolveProductPrice(item.product, item.priceTier || priceTier),
        ...(item.presentation ? { presentationId: item.presentation._id } : {}),
      };
    }),
    totalAmount: total,
    status: salesStatus,
    salesStatus,
    paymentStatus: "Pagado",
    paymentMethod: primaryMethod,
    paymentSplits: splits.map(({ method, amount }) => ({ method, amount })),
    deliveryStatus,
    source: "Dashboard",
    notes:
      totalCash > 0
        ? `Pago rápido - Efectivo recibido: $${totalCash}`
        : `Pago rápido - ${primaryMethod}`,
    // Omitted for users who sell from their own place; sent (possibly "") for admins.
    ...(location !== undefined ? { location } : {}),
    ...(seller !== undefined ? { seller } : {}),
  };
}

interface FinalizeBlockInput {
  itemCount: number;
  hasMissingPrice: boolean;
  stockErrors: { productName: string }[];
  creditBlocked: boolean;
  remaining: number;
  splitCount: number;
  currency: string;
}

// The first reason the sale cannot be charged, or null when it can. The UI shows it so a disabled button never looks broken.
export function getFinalizeBlockReason({
  itemCount,
  hasMissingPrice,
  stockErrors,
  creditBlocked,
  remaining,
  splitCount,
  currency,
}: FinalizeBlockInput): string | null {
  if (itemCount === 0) return "Agregá productos para cobrar.";
  if (hasMissingPrice) return "Hay productos sin precio.";
  if (stockErrors.length > 0)
    return `Sin stock suficiente: ${stockErrors[0].productName}.`;
  if (creditBlocked) return "El cliente supera su límite de crédito.";
  if (splitCount === 0) return "Elegí un método de pago.";
  if (remaining > 0) return `Falta cobrar ${currency} ${remaining.toFixed(2)}.`;

  return null;
}

export function useQuickSale({
  clientId,
  priceTier = "retail",
  checkCreditLimit = true,
  sucursalSale = false,
  salePlaceId,
  sellerId,
  placeStock,
}: UseQuickSaleOptions) {
  const [items, setItems] = useState<QuickSaleItem[]>([]);
  const [splits, setSplits] = useState<PaymentSplit[]>([]);
  const { settings } = useSettings();
  const queryClient = useQueryClient();

  // Fetch credit status if enabled and client is selected
  const { data: creditStatus } = useQuery({
    queryKey: ["quick-sale-credit", clientId],
    enabled: checkCreditLimit && Boolean(clientId) && clientId !== "",
    queryFn: async () => {
      const response = await api.get<CreditStatus>(
        `/clients/${clientId}/account/credit-status`,
      );

      return response.data;
    },
    staleTime: 30_000,
  });

  const currency = settings?.currency || "USD";
  const taxRate = sucursalSale ? 0 : (settings?.taxRate || 0) / 100;

  const addItem = useCallback(
    (
      product: Product,
      presentation?: Presentation,
      itemTier?: PriceTier,
    ): boolean => {
      let added = true;
      const effectiveTier = itemTier || priceTier;

      setItems((current) => {
        if (!canAddProductToCart(current, product, presentation, placeStock)) {
          added = false;

          return current;
        }
        const existing = current.find(
          (item) =>
            item.product._id === product._id &&
            item.presentation?._id === presentation?._id,
        );

        if (existing) {
          return current.map((item) =>
            item.product._id === product._id &&
            item.presentation?._id === presentation?._id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          );
        }

        return [
          ...current,
          {
            product,
            presentation,
            quantity: 1,
            priceTier: effectiveTier,
          },
        ];
      });

      return added;
    },
    [priceTier, placeStock],
  );

  // Combos skip the product stock check; the server rejects the sale if a component is short.
  const addCombo = useCallback(
    (combo: Combo) => {
      setItems((current) => {
        const existing = current.find((item) => item.combo?._id === combo._id);

        if (existing) {
          return current.map((item) =>
            item.combo?._id === combo._id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          );
        }

        return [
          ...current,
          {
            product: comboAsProduct(combo),
            combo,
            quantity: 1,
            priceTier: priceTier,
          },
        ];
      });
    },
    [priceTier],
  );

  const updateQuantity = useCallback(
    (productId: string, quantity: number, presentationId?: string) => {
      if (quantity <= 0) {
        setItems((current) =>
          current.filter(
            (item) =>
              !(
                item.product._id === productId &&
                item.presentation?._id === presentationId
              ),
          ),
        );
      } else {
        setItems((current) =>
          current.map((item) => {
            if (
              item.product._id !== productId ||
              item.presentation?._id !== presentationId
            )
              return item;
            // Keep the requested quantity: clamping it hid the over-stock error.
            // stockErrors blocks checkout and the cart shows what is missing.
            return { ...item, quantity };
          }),
        );
      }
    },
    [placeStock],
  );

  const removeItem = useCallback(
    (productId: string, presentationId?: string) => {
      setItems((current) =>
        current.filter(
          (item) =>
            !(
              item.product._id === productId &&
              item.presentation?._id === presentationId
            ),
        ),
      );
    },
    [],
  );

  const updateItemTier = useCallback(
    (productId: string, tier: PriceTier, presentationId?: string) => {
      setItems((current) =>
        current.map((item) => {
          const itemPresId = item.presentation?._id || null;
          const targetPresId = presentationId || null;

          return item.product._id === productId && itemPresId === targetPresId
            ? { ...item, priceTier: tier }
            : item;
        }),
      );
    },
    [],
  );

  const clearCart = useCallback(() => {
    setItems([]);
    setSplits([]);
  }, []);

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum +
          (item.presentation?.price ??
            resolveProductPrice(item.product, item.priceTier || priceTier)) *
            item.quantity,
        0,
      ),
    [items, priceTier],
  );

  // A sucursal sale needs a catalog price on every line; the server refuses it otherwise.
  const hasMissingPrice =
    sucursalSale &&
    items.some(
      (item) =>
        (item.presentation?.price ??
          resolveProductPrice(item.product, item.priceTier || priceTier)) <= 0,
    );

  const tax = useMemo(() => subtotal * taxRate, [subtotal, taxRate]);
  const total = useMemo(() => subtotal + tax, [subtotal, tax]);
  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const totalSplitAmount = useMemo(
    () => splits.reduce((sum, s) => sum + (s.amount || 0), 0),
    [splits],
  );
  const remaining = total - totalSplitAmount;

  const createOrderMutation = useMutation({
    mutationFn: async (extraData?: {
      vouchersToGenerate?: import("@shared/types").VoucherType[];
    }) => {
      const orderData = buildQuickSalePayload({
        clientId,
        items,
        total,
        splits,
        priceTier,
        salesStatus: settings?.quickSaleSalesStatus,
        deliveryStatus: settings?.quickSaleDeliveryStatus,
        location: salePlaceId,
        seller: sellerId,
      });
      // Sucursal sales record their full payment and delivery, but never comprobantes.
      const body = sucursalSale ? orderData : { ...orderData, ...extraData };
      const response = await api.post("/orders", body);

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["orders-infinite"] });
      queryClient.invalidateQueries({ queryKey: ["locations"] });
    },
  });

  const stockErrors = useMemo(
    () => validateCartStock(items, placeStock),
    [items, placeStock],
  );

  // Credit limit check
  const creditCheck = useMemo(() => {
    if (!creditStatus || creditStatus.creditLimit <= 0) {
      return { isBlocked: false, isWarning: false, remainingCredit: null };
    }

    const projectedBalance = creditStatus.currentBalance + total;
    const isOverLimit = projectedBalance > creditStatus.creditLimit;
    const isNearLimit =
      !isOverLimit && creditStatus.utilizationPercentage >= 80;
    const remainingCredit = Math.max(
      0,
      creditStatus.creditLimit - projectedBalance,
    );

    return {
      isBlocked: isOverLimit && settings?.blockOverCreditLimit !== false,
      isWarning: isNearLimit || isOverLimit,
      remainingCredit,
      projectedBalance,
      creditStatus,
    };
  }, [creditStatus, total, settings?.blockOverCreditLimit]);

  const finalizeBlockReason = getFinalizeBlockReason({
    itemCount: items.length,
    hasMissingPrice,
    stockErrors,
    creditBlocked: creditCheck.isBlocked,
    remaining,
    splitCount: splits.length,
    currency,
  });
  const canFinalize = finalizeBlockReason === null;

  return {
    finalizeBlockReason,
    items,
    addItem,
    addCombo,
    updateQuantity,
    removeItem,
    updateItemTier,
    hasMissingPrice,
    clearCart,
    subtotal,
    tax,
    total,
    itemCount,
    splits,
    setSplits,
    remaining,
    currency,
    stockErrors,
    priceTier,
    creditCheck,
    createOrder: createOrderMutation.mutateAsync,
    orderResult: createOrderMutation.data,
    isCreating: createOrderMutation.isPending,
    canFinalize,
  };
}
