import type {
  LocationKind,
  TransferPaymentMethod,
} from "@features/locations/types";

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRightLeft,
  CheckCircle2,
  Loader2,
  MapPin,
  Package,
  Plus,
  X,
} from "lucide-react";
import { usePermissions } from "@features/auth/hooks/usePermissions";
import { useAppToast } from "@features/notifications/components/AppToast";
import { useProducts } from "@features/products/hooks/useProducts";
import {
  useCreateLocation,
  useLoadStock,
  useLocationStock,
  useLocations,
  useTransferStock,
} from "@features/locations/hooks/useLocations";
import ProductSearchSelect, {
  type SearchableProduct,
} from "@features/locations/components/ProductSearchSelect";

type ActionKind = "create" | "load" | "transfer";

const PAID_METHOD_OPTIONS: { value: TransferPaymentMethod; label: string }[] = [
  { value: "cash", label: "Efectivo" },
  { value: "card", label: "Tarjeta" },
  { value: "transfer", label: "Transferencia" },
  { value: "mercadopago", label: "MercadoPago" },
];

interface ResultState {
  title: string;
  lines: string[];
}

const KIND_LABELS: Record<LocationKind, string> = {
  deposito: "Depósito",
  sucursal: "Sucursal",
};

const inputClass =
  "w-full rounded-xl border border-divider bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none";

const submitClass =
  "w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50";

const errorMessage = (error: unknown, fallback: string) => {
  const data = (
    error as {
      response?: { data?: { error?: { message?: string }; message?: string } };
    }
  )?.response?.data;

  return data?.error?.message ?? data?.message ?? fallback;
};

// Full-height drawer: a side panel on desktop, a full-screen sheet on phones.
function ActionDrawer({
  title,
  busy,
  busyText,
  onClose,
  children,
}: {
  title: string;
  busy: boolean;
  busyText: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      aria-label={title}
      aria-modal="true"
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
    >
      <button
        aria-label="Cerrar"
        className="absolute inset-0 bg-black/40"
        type="button"
        onClick={onClose}
      />
      <div className="relative flex h-full w-full flex-col bg-content1 shadow-2xl lg:max-w-md">
        <div className="flex items-center justify-between border-b border-divider px-5 py-4">
          <h2 className="text-base font-bold text-foreground">{title}</h2>
          <button
            className="flex h-8 w-8 items-center justify-center rounded-xl text-default-400 transition hover:bg-content2 hover:text-foreground"
            type="button"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {busy && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-content1/80"
            role="status"
          >
            <Loader2 className="animate-spin text-primary" size={32} />
            <p className="text-sm font-semibold text-foreground">{busyText}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Confirmation shown once an action has been saved.
function ResultModal({
  result,
  onClose,
}: {
  result: ResultState;
  onClose: () => void;
}) {
  return (
    <div
      aria-label={result.title}
      aria-modal="true"
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
    >
      <button
        aria-label="Cerrar"
        className="absolute inset-0 bg-black/50"
        type="button"
        onClick={onClose}
      />
      <div className="relative w-full max-w-sm space-y-4 rounded-2xl border border-divider bg-content1 p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="text-success" size={28} />
          <h2 className="text-base font-bold text-foreground">
            {result.title}
          </h2>
        </div>
        <ul className="space-y-1 text-sm text-default-600">
          {result.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <button className={submitClass} type="button" onClick={onClose}>
          Entendido
        </button>
      </div>
    </div>
  );
}

export default function LocationsPage() {
  const navigate = useNavigate();
  const { showToast } = useAppToast();
  const { can } = usePermissions();
  const isAdmin = can.manageSettings;

  const [drawer, setDrawer] = useState<ActionKind | null>(null);
  const [result, setResult] = useState<ResultState | null>(null);
  const closeDrawer = () => setDrawer(null);

  const { data: locations = [], isLoading } = useLocations();

  const { products } = useProducts();
  const deposits = locations.filter((l) => l.kind === "deposito");

  // Create
  const createLocation = useCreateLocation();
  const [newName, setNewName] = useState("");
  const [newKind, setNewKind] = useState<LocationKind>("sucursal");
  const [newAddress, setNewAddress] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();

    createLocation.mutate(
      { name, kind: newKind, address: newAddress.trim() },
      {
        onSuccess: () => {
          setResult({
            title: "Lugar creado",
            lines: [`${name} (${KIND_LABELS[newKind]})`],
          });
          setNewName("");
          setNewAddress("");
          closeDrawer();
        },
        onError: (error) =>
          showToast({
            variant: "error",
            message: errorMessage(error, "No se pudo crear el lugar"),
          }),
      },
    );
  };

  // Load
  const loadStock = useLoadStock();
  const [loadDepositId, setLoadDepositId] = useState("");
  const [loadProductId, setLoadProductId] = useState("");
  const [loadQuantity, setLoadQuantity] = useState("");

  const handleLoad = (e: React.FormEvent) => {
    e.preventDefault();
    const quantity = Number(loadQuantity);

    loadStock.mutate(
      { depositId: loadDepositId, productId: loadProductId, quantity },
      {
        onSuccess: (data: {
          product: string;
          location: string;
          stock: number;
        }) => {
          setResult({
            title: "Stock cargado",
            lines: [
              `${quantity} ${data.product} en ${data.location}`,
              `Stock del depósito ahora: ${data.stock}`,
            ],
          });
          setLoadQuantity("");
          closeDrawer();
        },
        onError: (error) =>
          showToast({
            variant: "error",
            message: errorMessage(error, "No se pudo cargar el stock"),
          }),
      },
    );
  };

  // Transfer: the product list and the quantity limit come from the origin's real stock.
  const transfer = useTransferStock();
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  // Returns from a sucursal: were the products sold there already paid, and with which method.
  const [paidAnswer, setPaidAnswer] = useState<"" | "yes" | "no">("");
  const [paidMethod, setPaidMethod] = useState<TransferPaymentMethod | "">("");

  const originIsBranch =
    locations.find((l) => l._id === fromId)?.kind === "sucursal";
  const paidAnswered =
    !originIsBranch ||
    paidAnswer === "no" ||
    (paidAnswer === "yes" && paidMethod !== "");

  const { data: originStock = [], isLoading: originLoading } = useLocationStock(
    fromId || null,
  );
  const { data: destinationStockRows = [] } = useLocationStock(toId || null);

  const availableProducts: SearchableProduct[] = useMemo(
    () =>
      originStock
        .filter((row) => row.stock > 0)
        .map((row) => ({
          _id: row.productId,
          name: row.name,
          available: row.stock,
          unitOfMeasure: row.unitOfMeasure,
        })),
    [originStock],
  );

  const availableForSelected =
    originStock.find((row) => row.productId === productId)?.stock ?? 0;
  const requested = Number(quantity);
  // What the destination already holds, so the owner sees the before and after of the move.
  const destinationHolds =
    destinationStockRows.find((row) => row.productId === productId)?.stock ?? 0;
  const originAfter = Math.max(
    0,
    availableForSelected - (requested > 0 ? requested : 0),
  );
  const transferError =
    !quantity || requested <= 0
      ? null
      : productId && requested > availableForSelected
        ? `No hay suficiente stock. Disponible en el origen: ${availableForSelected}.`
        : null;

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const payment = originIsBranch
      ? paidAnswer === "yes"
        ? { paid: true, paymentMethod: paidMethod as TransferPaymentMethod }
        : { paid: false }
      : {};

    transfer.mutate(
      {
        fromLocationId: fromId,
        toLocationId: toId,
        productId,
        quantity: requested,
        ...payment,
      },
      {
        onSuccess: (data: {
          product: string;
          from: { location: string; stock: number };
          to: { location: string; stock: number };
        }) => {
          setResult({
            title: "Transferencia realizada",
            lines: [
              `${requested} ${data.product}`,
              `${data.from.location}: ${data.from.stock} (origen)`,
              `${data.to.location}: ${data.to.stock} (destino)`,
            ],
          });
          setQuantity("");
          setProductId("");
          setPaidAnswer("");
          setPaidMethod("");
          closeDrawer();
        },
        onError: (error) =>
          showToast({
            variant: "error",
            message: errorMessage(error, "No se pudo transferir el stock"),
          }),
      },
    );
  };

  const loadProducts: SearchableProduct[] = products.map((p) => ({
    _id: p._id,
    name: p.name,
    sku: p.sku,
  }));

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-default-200 text-default-500 transition hover:bg-default-100"
          type="button"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={16} />
        </button>
        <div>
          <p className="section-kicker">Stock</p>
          <h1 className="text-xl font-bold text-foreground">Lugares</h1>
        </div>
      </div>

      {/* Actions: each opens a full-height drawer with its form */}
      {isAdmin && (
        <div className="grid gap-3 sm:grid-cols-3">
          <button
            className="flex items-center gap-3 rounded-2xl border border-default-200 bg-content1 p-4 text-left transition hover:border-primary/40 hover:bg-primary/5"
            type="button"
            onClick={() => setDrawer("create")}
          >
            <Plus className="text-primary" size={18} />
            <span className="text-sm font-bold text-foreground">
              Crear lugar
            </span>
          </button>
          <button
            className="flex items-center gap-3 rounded-2xl border border-default-200 bg-content1 p-4 text-left transition hover:border-primary/40 hover:bg-primary/5"
            type="button"
            onClick={() => setDrawer("load")}
          >
            <Package className="text-primary" size={18} />
            <span className="text-sm font-bold text-foreground">
              Cargar stock
            </span>
          </button>
          <button
            className="flex items-center gap-3 rounded-2xl border border-default-200 bg-content1 p-4 text-left transition hover:border-primary/40 hover:bg-primary/5"
            type="button"
            onClick={() => setDrawer("transfer")}
          >
            <ArrowRightLeft className="text-primary" size={18} />
            <span className="text-sm font-bold text-foreground">
              Transferir
            </span>
          </button>
        </div>
      )}

      {/* List */}
      <section className="rounded-2xl border border-default-200 bg-content1 p-5 space-y-3">
        <h2 className="text-sm font-bold text-foreground">
          Depósitos y sucursales
        </h2>
        {isLoading ? (
          <p className="text-sm text-default-500">Cargando lugares...</p>
        ) : locations.length === 0 ? (
          <p className="text-sm text-default-500">
            Todavía no hay lugares cargados.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {locations.map((loc) => (
              <button
                key={loc._id}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${"border-divider hover:border-primary/30 hover:bg-primary/5"}`}
                type="button"
                onClick={() => navigate(`/locations/${loc._id}`)}
              >
                <MapPin className="mt-0.5 text-primary" size={18} />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground">
                    {loc.name}
                  </p>
                  <p className="text-xs text-default-500">
                    {KIND_LABELS[loc.kind]}
                    {loc.address ? ` · ${loc.address}` : ""}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {isAdmin && drawer === "create" && (
        <ActionDrawer
          busy={createLocation.isPending}
          busyText="Creando lugar..."
          title="Nuevo lugar"
          onClose={closeDrawer}
        >
          <form className="space-y-3" onSubmit={handleCreate}>
            <input
              required
              className={inputClass}
              placeholder="Nombre"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <select
              className={inputClass}
              value={newKind}
              onChange={(e) => setNewKind(e.target.value as LocationKind)}
            >
              <option value="sucursal">Sucursal</option>
              <option value="deposito">Depósito</option>
            </select>
            <input
              className={inputClass}
              placeholder="Dirección (opcional)"
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
            />
            <button
              className={submitClass}
              disabled={createLocation.isPending || !newName.trim()}
              type="submit"
            >
              Crear lugar
            </button>
          </form>
        </ActionDrawer>
      )}

      {isAdmin && drawer === "load" && (
        <ActionDrawer
          busy={loadStock.isPending}
          busyText="Cargando stock..."
          title="Cargar stock en un depósito"
          onClose={closeDrawer}
        >
          <form className="space-y-3" onSubmit={handleLoad}>
            <select
              required
              className={inputClass}
              value={loadDepositId}
              onChange={(e) => setLoadDepositId(e.target.value)}
            >
              <option value="">Depósito</option>
              {deposits.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name}
                </option>
              ))}
            </select>
            <ProductSearchSelect
              placeholder="Buscar producto para cargar"
              products={loadProducts}
              value={loadProductId}
              onChange={setLoadProductId}
            />
            <input
              required
              className={inputClass}
              min="0"
              placeholder="Cantidad recibida"
              step="any"
              type="number"
              value={loadQuantity}
              onChange={(e) => setLoadQuantity(e.target.value)}
            />
            <button
              className={submitClass}
              disabled={
                loadStock.isPending ||
                !loadDepositId ||
                !loadProductId ||
                !(Number(loadQuantity) > 0)
              }
              type="submit"
            >
              Cargar stock
            </button>
          </form>
        </ActionDrawer>
      )}

      {isAdmin && drawer === "transfer" && (
        <ActionDrawer
          busy={transfer.isPending}
          busyText="Transfiriendo stock..."
          title="Transferir stock"
          onClose={closeDrawer}
        >
          <form className="space-y-3" onSubmit={handleTransfer}>
            <select
              required
              className={inputClass}
              value={fromId}
              onChange={(e) => {
                setFromId(e.target.value);
                setProductId("");
                setToId((current) =>
                  current === e.target.value ? "" : current,
                );
                setPaidAnswer("");
                setPaidMethod("");
              }}
            >
              <option value="">Lugar de origen</option>
              {locations.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name} ({KIND_LABELS[l.kind]})
                </option>
              ))}
            </select>
            <select
              required
              className={inputClass}
              value={toId}
              onChange={(e) => setToId(e.target.value)}
            >
              <option value="">Lugar de destino</option>
              {locations
                .filter((l) => l._id !== fromId)
                .map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.name} ({KIND_LABELS[l.kind]})
                  </option>
                ))}
            </select>

            {originIsBranch && (
              <div className="space-y-2 rounded-xl border border-default-200 p-3">
                <p className="text-sm font-semibold text-foreground">
                  ¿Estos productos ya fueron pagados?
                </p>
                <div className="flex gap-2">
                  {(["yes", "no"] as const).map((answer) => (
                    <button
                      key={answer}
                      className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                        paidAnswer === answer
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-default-200 text-default-500 hover:bg-default-100"
                      }`}
                      type="button"
                      onClick={() => {
                        setPaidAnswer(answer);
                        if (answer === "no") setPaidMethod("");
                      }}
                    >
                      {answer === "yes" ? "Sí" : "No"}
                    </button>
                  ))}
                </div>
                {paidAnswer === "yes" && (
                  <select
                    required
                    className={inputClass}
                    value={paidMethod}
                    onChange={(e) =>
                      setPaidMethod(
                        e.target.value as TransferPaymentMethod | "",
                      )
                    }
                  >
                    <option value="">¿Con qué método?</option>
                    {PAID_METHOD_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {fromId && (
              <p className="text-xs text-default-500">
                {originLoading
                  ? "Calculando stock disponible..."
                  : availableProducts.length === 0
                    ? "Este depósito no tiene stock para transferir."
                    : `${availableProducts.length} productos con stock en el origen.`}
              </p>
            )}

            <ProductSearchSelect
              disabled={!fromId}
              placeholder={
                fromId
                  ? "Buscar producto con stock"
                  : "Elegí primero el depósito de origen"
              }
              products={availableProducts}
              value={productId}
              onChange={setProductId}
            />
            <div className="space-y-1">
              <input
                required
                className={inputClass}
                min="0"
                placeholder="Cantidad"
                step="any"
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
              {transferError && (
                <p className="text-xs font-semibold text-danger">
                  {transferError}
                </p>
              )}
              {productId && toId && (
                <p className="text-xs text-default-500">
                  Hoy hay {destinationHolds} en el destino. Quedan {originAfter}{" "}
                  en el origen después de transferir.
                </p>
              )}
            </div>
            <button
              className={submitClass}
              disabled={
                transfer.isPending ||
                !fromId ||
                !toId ||
                !productId ||
                !(requested > 0) ||
                Boolean(transferError) ||
                !paidAnswered
              }
              type="submit"
            >
              Transferir
            </button>
          </form>
        </ActionDrawer>
      )}

      {result && (
        <ResultModal result={result} onClose={() => setResult(null)} />
      )}
    </div>
  );
}
