import { Skeleton } from "@shared/components/skeleton/primitives";
import { ProductsListSkeleton } from "@shared/components/skeleton/screens";
import { useEffect, useMemo, useState } from "react";
import {
  Boxes,
  Search,
  Plus,
  Layers3,
  X,
  ChevronRight,
  FileSpreadsheet,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@heroui/button";
import {
  useProducts,
  usePaginatedProducts,
  useProductDetail,
} from "@features/products/hooks/useProducts";
import { useProductGroups } from "@features/products/hooks/useProductGroups";
import { useIsDesktop } from "@shared/hooks/useIsDesktop";
import { useSettings } from "@features/settings/hooks/useSettings";
import { Product, PriceTier } from "@shared/types";
import { useAppToast } from "@features/notifications/components/AppToast";
import { formatCompactCurrency } from "@shared/utils/currency";
import { getErrorMessage } from "@shared/utils/errors";
import { getAvailableStock, getCentralStock } from "@features/products/utils/stock";

import {
  ProductFormModal,
  PresentationFormState,
  ProductFormState,
  emptyPresentation,
  emptyForm,
} from "../components/ProductFormModal";
import { ProductDetailPanel } from "../components/ProductDetailPanel";
import ImportProductsModal from "../components/ImportProductsModal";

function slugifyText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toUpperCase();
}

/**
 * Genera un acrónimo inteligente a partir del nombre.
 * Toma la primera letra de cada palabra, o las primeras 3 letras si es una sola palabra.
 * Ej: "Alimento Balanceado Premium" → "ABP", "Harina" → "HAR"
 */
function buildNameAcronym(name: string, maxLen = 5): string {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) return "ITEM";
  if (words.length === 1) {
    // Palabra única: primeras N letras
    return slugifyText(words[0]).replace(/-/g, "").slice(0, maxLen) || "ITEM";
  }
  // Múltiples palabras: primera letra de cada una
  const acronym = words
    .filter((w) => w.length > 1 || w === words[0]) // skip artículos (pero incluir primera palabra)
    .map((w) => slugifyText(w)[0])
    .join("")
    .slice(0, maxLen);

  return acronym || "ITEM";
}

function buildSuggestedSku(
  name: string,
  categories: string[],
  existingSkus: string[],
) {
  const categoryPrefix =
    slugifyText(categories[0] || "GEN").slice(0, 3) || "GEN";
  const namePrefix = buildNameAcronym(name, 5);
  const base = `${categoryPrefix}-${namePrefix}`;

  let candidate = base;
  let sequence = 1;

  while (existingSkus.includes(candidate)) {
    sequence += 1;
    candidate = `${base}-${String(sequence).padStart(2, "0")}`;
  }

  return candidate;
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ProductsPage() {
  const navigate = useNavigate();
  const { productId } = useParams<{ productId?: string }>();
  const isDesktop = useIsDesktop();

  const { settings } = useSettings();
  const currency = settings?.currency || "USD";
  const {
    createProduct,
    updateProduct,
    deleteProduct,
    isCreating,
    isUpdating,
    isDeleting,
  } = useProducts({ enabled: false });
  const { showToast } = useAppToast();

  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [groupFilter, setGroupFilter] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState<ProductFormState>({
    ...emptyForm,
    unitOfMeasure: settings?.defaultUnitOfMeasure || emptyForm.unitOfMeasure,
  });
  const [showImportModal, setShowImportModal] = useState(false);

  // "all", "low_stock" and "inactive" are fixed chips; any other chip is a category
  const fixedChips = ["all", "low_stock", "inactive"];
  const { products, total, totalPages, loading, categories } =
    usePaginatedProducts({
      page: currentPage,
      limit: 10,
      search: searchTerm,
      category: fixedChips.includes(activeFilter) ? undefined : activeFilter,
      lowStock: activeFilter === "low_stock",
      status: activeFilter === "inactive" ? "inactive" : undefined,
      group: groupFilter || undefined,
    });

  const queryClient = useQueryClient();

  const safeProducts = useMemo(
    () =>
      products.filter((p): p is Product =>
        Boolean(p && typeof p === "object" && p._id),
      ),
    [products],
  );

  const { product: selectedProduct } = useProductDetail(productId);

  // Debounced search: apply when user stops typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchQuery);
      setCurrentPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (showEditModal && selectedProduct) {
      setFormData({
        sku: selectedProduct.sku || "",
        barcode: selectedProduct.barcode || "",
        name: selectedProduct.name || "",
        description: selectedProduct.description || "",
        price: selectedProduct.price?.toString() || "",
        costPrice: selectedProduct.costPrice?.toString() || "",
        stock: selectedProduct.stock?.toString() || "0",
        minStock: selectedProduct.minStock?.toString() || "0",
        categoryInput: "",
        group: selectedProduct.group || "",
        unitOfMeasure: selectedProduct.unitOfMeasure || "unidad",
        categories: selectedProduct.categories || [],
        type: selectedProduct.type || "finished",
        presentations: (selectedProduct.presentations || []).map((p) => ({
          _id: p._id,
          sku: p.sku || "",
          barcode: p.barcode || "",
          name: p.name,
          unitOfMeasure: p.unitOfMeasure || "unidad",
          price: p.price?.toString() || "",
          cost: p.cost?.toString() || "",
          equivalentQty: p.equivalentQty?.toString() || "1",
          isActive: p.isActive !== false,
        })),
        priceTiers: selectedProduct.priceTiers || {
          retail: undefined,
          wholesale: undefined,
          distributor: undefined,
        },
      });
    }
  }, [showEditModal, selectedProduct]);

  const { groups: groupTotals } = useProductGroups();

  const existingSkus = useMemo(
    () =>
      safeProducts
        .map((p) => p.sku)
        .filter(Boolean)
        .map((sku) => sku!.toUpperCase()),
    [safeProducts],
  );

  const suggestedSku = useMemo(() => {
    const currentSku = selectedProduct?.sku?.toUpperCase();
    const remainingSkus = currentSku
      ? existingSkus.filter((sku) => sku !== currentSku)
      : existingSkus;

    return buildSuggestedSku(formData.name, formData.categories, remainingSkus);
  }, [existingSkus, formData.categories, formData.name, selectedProduct?.sku]);

  const lowStockCount = safeProducts.filter(
    (p) => p.stock <= (p.minStock || settings?.lowStockThreshold || 5),
  ).length;

  const resetForm = () =>
    setFormData({
      ...emptyForm,
      unitOfMeasure: settings?.defaultUnitOfMeasure || emptyForm.unitOfMeasure,
    });

  const handleFormChange = (field: keyof ProductFormState, value: string) => {
    // Handle nested price tier fields
    if (field.startsWith("priceTier_")) {
      const tier = field.replace("priceTier_", "") as PriceTier;

      setFormData((prev) => ({
        ...prev,
        priceTiers: {
          ...prev.priceTiers,
          [tier]: value === "" ? undefined : Number(value),
        },
      }));

      return;
    }
    // When base price changes, sync to retail tier
    if (field === "price") {
      setFormData((prev) => ({
        ...prev,
        price: value,
        priceTiers: {
          ...prev.priceTiers,
          retail: value === "" ? undefined : Number(value),
        },
      }));

      return;
    }
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const buildPayload = () => ({
    sku: formData.sku || undefined,
    barcode: formData.barcode || undefined,
    name: formData.name.trim(),
    description: formData.description.trim() || undefined,
    price: Number(formData.price || 0),
    costPrice: formData.costPrice ? Number(formData.costPrice) : undefined,
    stock: Number(formData.stock || 0),
    minStock: Number(formData.minStock || 0),
    category: formData.categories[0] || undefined,
    categories: formData.categories,
    // null clears the group on edit
    group: formData.group.trim() || null,
    unitOfMeasure: formData.unitOfMeasure || "unidad",
    type: formData.type || undefined,
    presentations: formData.presentations.map((p) => ({
      ...(p._id ? { _id: p._id } : {}),
      sku: p.sku || undefined,
      barcode: p.barcode || undefined,
      name: p.name.trim(),
      unitOfMeasure: p.unitOfMeasure || "unidad",
      price: Number(p.price || 0),
      cost: p.cost ? Number(p.cost) : undefined,
      equivalentQty: Number(p.equivalentQty || 1),
      isActive: p.isActive,
    })) as Product["presentations"],
    priceTiers: formData.priceTiers || undefined,
  });

  const handleCreateProduct = async () => {
    if (!formData.name.trim()) {
      showToast({
        variant: "warning",
        message: "Completa al menos el nombre.",
      });

      return;
    }
    if (formData.type !== "raw_material" && formData.presentations.length > 0) {
      const invalidPresentation = formData.presentations.find(
        (p) => !p.name.trim(),
      );

      if (invalidPresentation) {
        showToast({
          variant: "warning",
          message: "Todas las presentaciones deben tener un nombre.",
        });

        return;
      }
      const hasPrice = formData.presentations.some(
        (p) => p.isActive !== false && Number(p.price) > 0,
      );

      if (!hasPrice) {
        showToast({
          variant: "warning",
          message: "Al menos un formato de venta activo debe tener precio.",
        });

        return;
      }
    }
    try {
      await createProduct(buildPayload());
      resetForm();
      setShowCreateModal(false);
      showToast({
        variant: "success",
        message: "Artículo creado correctamente.",
      });
    } catch (error) {
      showToast({
        variant: "error",
        message: getErrorMessage(error, "No se pudo crear el producto."),
      });
    }
  };

  const handleUpdateProduct = async () => {
    if (!productId) return;
    try {
      await updateProduct({ id: productId, productData: buildPayload() });
      setShowEditModal(false);
      showToast({
        variant: "success",
        message: "Producto actualizado correctamente.",
      });
    } catch (error) {
      showToast({
        variant: "error",
        message: getErrorMessage(error, "No se pudo actualizar el producto."),
      });
    }
  };

  const handleDeleteProduct = async () => {
    if (!productId || !selectedProduct) return;
    const confirmed = window.confirm(
      `¿Querés desactivar el producto "${selectedProduct.name}"?`,
    );

    if (!confirmed) return;
    try {
      await deleteProduct(productId);
      navigate("/products");
      showToast({
        variant: "success",
        message: "Producto desactivado correctamente.",
      });
    } catch (error) {
      showToast({
        variant: "error",
        message: getErrorMessage(error, "No se pudo desactivar el producto."),
      });
    }
  };

  const handleAddCategory = () => {
    const normalized = formData.categoryInput.trim();

    if (!normalized) return;
    setFormData((prev) => ({
      ...prev,
      categories: prev.categories.includes(normalized)
        ? prev.categories
        : [...prev.categories, normalized],
      categoryInput: "",
    }));
  };

  const handleRemoveCategory = (category: string) =>
    setFormData((prev) => ({
      ...prev,
      categories: prev.categories.filter((item) => item !== category),
    }));

  const handleAddPresentation = () =>
    setFormData((prev) => ({
      ...prev,
      presentations: [
        ...prev.presentations,
        {
          ...emptyPresentation(),
          unitOfMeasure: prev.unitOfMeasure || "unidad",
        },
      ],
    }));

  const handleUpdatePresentation = (
    index: number,
    field: keyof PresentationFormState,
    value: string | boolean,
  ) =>
    setFormData((prev) => ({
      ...prev,
      presentations: prev.presentations.map((p, i) =>
        i === index ? { ...p, [field]: value } : p,
      ),
    }));

  const handleRemovePresentation = (index: number) =>
    setFormData((prev) => ({
      ...prev,
      presentations: prev.presentations.filter((_, i) => i !== index),
    }));

  // Mobile: full-screen detail
  if (!isDesktop && productId) {
    return (
      <div className="flex min-h-dvh flex-col bg-background">
        <ProductDetailPanel
          currency={currency}
          isDeleting={isDeleting}
          isDesktop={false}
          productId={productId}
          onDelete={handleDeleteProduct}
          onEdit={() => setShowEditModal(true)}
        />
        {showEditModal && (
          <ProductFormModal
            currency={currency}
            existingCategories={categories}
            formData={formData}
            isDesktop={false}
            mode="edit"
            submitting={isUpdating}
            suggestedSku={suggestedSku}
            onAddCategory={handleAddCategory}
            onAddPresentation={handleAddPresentation}
            onChange={handleFormChange}
            onClose={() => setShowEditModal(false)}
            onRemoveCategory={handleRemoveCategory}
            onRemovePresentation={handleRemovePresentation}
            onSubmit={handleUpdateProduct}
            onUpdatePresentation={handleUpdatePresentation}
            onUseSuggestedSku={() => handleFormChange("sku", suggestedSku)}
          />
        )}
      </div>
    );
  }

  // ── List panel (shared mobile + desktop left column) ──────────────────────

  const listPanel = (
    <div className="flex flex-col">
      {/* Header */}
      <div className="page-header">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="page-title">Catálogo de artículos</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              className="hidden sm:flex"
              size="sm"
              startContent={<FileSpreadsheet size={14} />}
              variant="flat"
              onPress={() => setShowImportModal(true)}
            >
              Importar
            </Button>
            <button
              className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[0_8px_20px_rgba(217,119,6,0.35)] transition hover:scale-105 sm:flex"
              onClick={() => {
                resetForm();
                setShowCreateModal(true);
              }}
            >
              <Plus size={18} />
            </button>
          </div>
        </div>

        {/* Summary */}
        <p className="mt-3 text-sm text-default-500">
          {loading && safeProducts.length === 0 ? (
            <Skeleton className="inline-block h-3.5 w-28 rounded-md align-middle" />
          ) : (
            <>
              {total || safeProducts.length}{" "}
              {(total || safeProducts.length) === 1 ? "artículo" : "artículos"}
            </>
          )}
          {lowStockCount > 0 && (
            <>
              {" · "}
              <span className="font-semibold text-danger">
                {lowStockCount} con stock bajo
              </span>
            </>
          )}
        </p>

        {/* Search */}
        <div className="search-bar mt-4">
          <Search className="shrink-0 text-default-400" size={16} />
          <input
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-default-400 focus:outline-none"
            placeholder="Buscar por nombre o SKU..."
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              className="shrink-0 text-default-400 hover:text-foreground"
              onClick={() => setSearchQuery("")}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Group totals: each flavor keeps its own stock, this sums the family */}
      {groupTotals.length > 0 && (
        <div className="flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
          {groupTotals.map((g) => (
            <button
              key={g.group}
              aria-pressed={groupFilter === g.group}
              className={`shrink-0 rounded-xl border px-3 py-2 text-[11px] font-semibold transition ${
                groupFilter === g.group
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-divider/20 bg-content1 text-default-600"
              }`}
              type="button"
              onClick={() => {
                setGroupFilter((current) =>
                  current === g.group ? "" : g.group,
                );
                setCurrentPage(1);
              }}
            >
              <span className="text-foreground">{g.group}</span>
              {" · "}
              {g.products} {g.products === 1 ? "sabor" : "sabores"} ·{" "}
              {g.totalStock} u.
            </button>
          ))}
        </div>
      )}

      {/* Category filters */}
      <div className="flex gap-2 overflow-x-auto px-4 py-3 no-scrollbar lg:flex-wrap lg:overflow-visible">
        {[
          { key: "all", label: "Todos" },
          { key: "low_stock", label: "Críticos" },
          { key: "inactive", label: "Desactivados" },
          ...categories.map((cat) => ({ key: cat, label: cat })),
        ].map(({ key, label }) => (
          <button
            key={key}
            className={`shrink-0 rounded-full px-4 py-1.5 text-[11px] font-bold tracking-wide transition ${
              activeFilter === key
                ? key === "low_stock"
                  ? "bg-danger text-danger-foreground"
                  : "bg-primary text-primary-foreground"
                : "app-panel-soft text-default-600"
            }`}
            onClick={() => {
              setActiveFilter(key);
              setCurrentPage(1);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Product list */}
      <div className="px-4 pb-28 space-y-2">
        {loading && products.length === 0 ? (
          <ProductsListSkeleton />
        ) : products.length > 0 ? (
          <>
            {products.map((product) => {
              const defaultPres =
                product.presentations?.find(
                  (p) =>
                    p._id === product.defaultPresentationId &&
                    p.isActive !== false,
                ) ||
                product.presentations?.find((p) => p.isActive !== false) ||
                null;
              const isRawMaterial = product.type === "raw_material";
              const displayPrice = defaultPres
                ? isRawMaterial
                  ? defaultPres.cost || 0
                  : defaultPres.price
                : product.price || 0;
              const displayCost = isRawMaterial
                ? defaultPres?.cost || null
                : defaultPres && product.costPrice != null
                  ? product.costPrice * (defaultPres.equivalentQty || 1)
                  : undefined;
              const displayStock = defaultPres
                ? getAvailableStock(product, defaultPres)
                : product.stock;
              const centralStockValue = getCentralStock(product, defaultPres || undefined);
              const centralStockText =
                centralStockValue === null ? null : String(centralStockValue);
              const stockForAlert = product.stock;
              const isLow =
                stockForAlert <=
                (product.minStock || settings?.lowStockThreshold || 5);
              const isOut = stockForAlert <= 0;
              const displayUnit =
                defaultPres?.unitOfMeasure || product.unitOfMeasure || "u.";
              const productCats =
                product.categories && product.categories.length > 0
                  ? product.categories
                  : product.category
                    ? [product.category]
                    : [];
              const isSelected = product._id === productId;
              const marginPct =
                displayCost != null && displayCost > 0 && displayPrice > 0
                  ? ((displayPrice - displayCost) / displayPrice) * 100
                  : null;

              return (
                <div
                  key={product._id}
                  className={`list-row flex w-full items-center gap-3 ${isSelected ? "border-primary/30 bg-primary/8 shadow-sm" : ""}`}
                >
                  <button
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    type="button"
                    onClick={() => navigate(`/products/${product._id}`)}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isOut ? "bg-danger/15 text-danger" : isLow ? "bg-warning/15 text-warning" : "bg-primary/12 text-primary"}`}
                    >
                      <Boxes size={18} />
                    </div>

                    <div className="min-w-0 flex-1 text-left">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {product.name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2">
                        <span className="font-mono text-xs text-default-400">
                          {product.barcode
                            ? `${product.barcode.slice(0, 13)}`
                            : product.sku || "—"}
                        </span>
                        {productCats.slice(0, isDesktop ? 2 : 1).map((cat) => (
                          <span
                            key={cat}
                            className="badge bg-content2/70 text-default-500"
                          >
                            {cat}
                          </span>
                        ))}
                      </div>
                      {!isDesktop && (
                        <p
                          className={`mt-1 text-xs font-semibold ${isOut || isLow ? "text-danger" : "text-default-500"}`}
                        >
                          {isOut
                            ? "Sin stock"
                            : `Total ${displayStock} ${displayUnit}`}
                          {centralStockText !== null &&
                            ` · Depósito central ${centralStockText} ${displayUnit}`}
                        </p>
                      )}
                      {product.presentations &&
                        product.presentations.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {product.presentations
                              .filter((pr) => pr.isActive !== false)
                              .slice(0, isDesktop ? 3 : 2)
                              .map((pres) => {
                                const presStock = getAvailableStock(
                                  product,
                                  pres,
                                );
                                const presOut = presStock <= 0;

                                return (
                                  <span
                                    key={pres._id}
                                    className={`badge text-[10px] ${presOut ? "bg-danger/15 text-danger" : "bg-content2/70 text-default-500"}`}
                                  >
                                    {pres.name}: {presOut ? "0" : presStock}
                                  </span>
                                );
                              })}
                            {product.presentations.filter(
                              (pr) => pr.isActive !== false,
                            ).length > (isDesktop ? 3 : 2) && (
                              <span className="badge text-[10px] bg-content2/70 text-default-500">
                                +
                                {product.presentations.filter(
                                  (pr) => pr.isActive !== false,
                                ).length - (isDesktop ? 3 : 2)}
                              </span>
                            )}
                          </div>
                        )}
                    </div>

                    {isDesktop && (
                      <div className="hidden lg:block shrink-0 w-28 text-right">
                        <p className="text-[10px] uppercase tracking-wide text-default-400">
                          Total
                        </p>
                        <p
                          className={`text-xs font-semibold ${isOut || isLow ? "text-danger" : "text-default-500"}`}
                        >
                          {isOut
                            ? "Sin stock"
                            : `${displayStock} ${displayUnit}`}
                        </p>
                        {centralStockText !== null && (
                          <p className="text-[10px] text-default-400">
                            Depósito central {centralStockText} {displayUnit}
                          </p>
                        )}
                        {isLow && !isOut && (
                          <p className="text-[10px] text-warning">Stock bajo</p>
                        )}
                      </div>
                    )}

                    {isDesktop && (
                      <div className="hidden lg:block shrink-0 w-24 text-right">
                        <p className="text-[10px] uppercase tracking-wide text-default-400">
                          Costo
                        </p>
                        <p className="text-xs font-semibold text-default-500">
                          {displayCost != null
                            ? formatCompactCurrency(displayCost, currency)
                            : "—"}
                        </p>
                      </div>
                    )}

                    {isDesktop && (
                      <div className="hidden lg:block shrink-0 w-20 text-right">
                        <p className="text-[10px] uppercase tracking-wide text-default-400">
                          Margen
                        </p>
                        <p
                          className={`text-xs font-semibold ${marginPct == null ? "text-default-400" : marginPct >= 0 ? "text-success" : "text-danger"}`}
                        >
                          {marginPct == null ? "—" : `${marginPct.toFixed(1)}%`}
                        </p>
                      </div>
                    )}

                    <div className="shrink-0 text-right">
                      {isDesktop && (
                        <p className="text-[10px] uppercase tracking-wide text-default-400">
                          Precio
                        </p>
                      )}
                      <p className="text-sm font-bold text-foreground">
                        {formatCompactCurrency(displayPrice, currency)}
                      </p>
                    </div>

                    <ChevronRight
                      className={`shrink-0 ${isSelected ? "text-primary" : "text-default-300"}`}
                      size={16}
                    />
                  </button>
                </div>
              );
            })}

            {/* Pagination for all screen sizes */}
            {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 py-3">
              <button
                className="rounded-xl border border-divider/30 px-4 py-2 text-xs font-bold text-default-500 hover:bg-content2/60 disabled:opacity-30 disabled:cursor-not-allowed transition"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                Anterior
              </button>
              <span className="text-xs font-semibold text-default-500">
                Pág. {currentPage} de {totalPages || 1}
              </span>
              <button
                className="rounded-xl border border-divider/30 px-4 py-2 text-xs font-bold text-default-500 hover:bg-content2/60 disabled:opacity-30 disabled:cursor-not-allowed transition"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                Siguiente
              </button>
            </div>
            )}
          </>
        ) : (
          <div className="py-16 text-center text-default-400">
            <Layers3 className="mx-auto mb-3" size={28} />
            <p className="text-sm font-medium">No se encontraron productos</p>
          </div>
        )}
      </div>

      {/* Mobile FABs */}
      {!isDesktop && (
        <>
          <button
            className="fixed bottom-[170px] right-7 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-content2 text-foreground shadow-lg transition-transform hover:scale-105 active:scale-95"
            onClick={() => setShowImportModal(true)}
          >
            <FileSpreadsheet size={18} />
          </button>
          <button
            className="fixed bottom-[100px] right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_16px_34px_rgba(217,119,6,0.35)] transition-transform hover:scale-105 active:scale-95"
            onClick={() => {
              resetForm();
              setShowCreateModal(true);
            }}
          >
            <Plus size={26} strokeWidth={2.5} />
          </button>
        </>
      )}
    </div>
  );

  // ── Modals (rendered outside grid so they don't clip) ─────────────────────

  const modals = (
    <>
      {showCreateModal && (
        <ProductFormModal
          currency={currency}
          existingCategories={categories}
          formData={formData}
          isDesktop={isDesktop}
          mode="create"
          submitting={isCreating}
          suggestedSku={suggestedSku}
          onAddCategory={handleAddCategory}
          onAddPresentation={handleAddPresentation}
          onChange={handleFormChange}
          onClose={() => {
            setShowCreateModal(false);
            resetForm();
          }}
          onRemoveCategory={handleRemoveCategory}
          onRemovePresentation={handleRemovePresentation}
          onSubmit={handleCreateProduct}
          onUpdatePresentation={handleUpdatePresentation}
          onUseSuggestedSku={() => handleFormChange("sku", suggestedSku)}
        />
      )}
      {showEditModal && (
        <ProductFormModal
          currency={currency}
          existingCategories={categories}
          formData={formData}
          isDesktop={isDesktop}
          mode="edit"
          submitting={isUpdating}
          suggestedSku={suggestedSku}
          onAddCategory={handleAddCategory}
          onAddPresentation={handleAddPresentation}
          onChange={handleFormChange}
          onClose={() => setShowEditModal(false)}
          onRemoveCategory={handleRemoveCategory}
          onRemovePresentation={handleRemovePresentation}
          onSubmit={handleUpdateProduct}
          onUpdatePresentation={handleUpdatePresentation}
          onUseSuggestedSku={() => handleFormChange("sku", suggestedSku)}
        />
      )}
      <ImportProductsModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImported={() => {
          queryClient.invalidateQueries({ queryKey: ["products-infinite"] });
          setShowImportModal(false);
        }}
      />
    </>
  );

  // Desktop: full-width list + slide-over panel
  if (isDesktop) {
    return (
      <div className="h-full">
        {listPanel}

        {/* Backdrop */}
        <div
          className={`fixed inset-0 z-40 transition-[color,background-color,border-color,box-shadow,opacity,transform] duration-300 ${productId ? "bg-black/30 backdrop-blur-[2px]" : "pointer-events-none opacity-0"}`}
          role="presentation"
          onClick={() => navigate("/products")}
        />

        {/* Slide-over panel */}
        <div
          className={`fixed right-0 top-0 z-50 h-dvh w-[min(700px,58vw)] overflow-y-auto border-l border-white/10 bg-content1 shadow-[-24px_0_60px_rgba(40,25,15,0.28)] transition-transform duration-300 ease-in-out ${productId ? "translate-x-0" : "translate-x-full"}`}
        >
          {productId && (
            <ProductDetailPanel
              currency={currency}
              isDeleting={isDeleting}
              isDesktop={true}
              productId={productId}
              onClose={() => navigate("/products")}
              onDelete={handleDeleteProduct}
              onEdit={() => setShowEditModal(true)}
            />
          )}
        </div>

        {modals}
      </div>
    );
  }

  // Mobile: full-screen list
  return (
    <div className="flex min-h-dvh flex-col bg-background pb-52 lg:pb-28">
      {listPanel}
      {modals}
    </div>
  );
}
