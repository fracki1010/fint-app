import { Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Boxes, Tag } from "lucide-react";
import { useAuth } from "@features/auth/hooks/useAuth";
import { useProductDetail } from "@features/products/hooks/useProducts";
import { formatCurrency } from "@shared/utils/currency";

// Product as seen by a sucursal: its own place stock and the sale prices only.
// The backend already strips cost and other places; this page never asks for them.
export default function LocationProductPage() {
  const { locationId = "", productId = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { product, loading, error } = useProductDetail(productId);

  // A sucursal only reads its own place, whatever the URL says.
  if (
    user?.role === "sucursal" &&
    user.location &&
    locationId !== user.location
  ) {
    return (
      <Navigate
        replace
        to={`/locations/${user.location}/products/${productId}`}
      />
    );
  }

  const presentations = (product?.presentations ?? []).filter(
    (p) => p.isActive !== false,
  );
  const unit = product?.unitOfMeasure || "unidad";
  // Some products only price their presentations: show the lowest one then.
  const salePrice =
    product?.price ||
    (presentations.length > 0
      ? Math.min(...presentations.map((p) => p.price))
      : 0);

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button
          aria-label="Volver al lugar"
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-default-200 text-default-500 transition hover:bg-default-100"
          type="button"
          onClick={() => navigate(`/locations/${locationId}`)}
        >
          <ArrowLeft size={16} />
        </button>
        <p className="section-kicker">Producto</p>
      </div>

      {loading ? (
        <p className="text-sm text-default-500">Cargando producto...</p>
      ) : error || !product ? (
        <p className="text-sm text-danger">No se pudo cargar el producto.</p>
      ) : (
        <>
          <div className="rounded-2xl border border-default-200 bg-content1 p-5">
            <h1 className="text-xl font-bold text-foreground">
              {product.name}
            </h1>
            {product.group && (
              <p className="mt-1 text-sm text-default-500">{product.group}</p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-default-200 bg-content1 p-4">
              <div className="flex items-center gap-2 text-default-500">
                <Boxes className="text-primary" size={14} />
                <p className="text-xs">Stock en tu sucursal</p>
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground">
                {product.stock} {unit}
              </p>
            </div>
            <div className="rounded-2xl border border-default-200 bg-content1 p-4">
              <div className="flex items-center gap-2 text-default-500">
                <Tag className="text-primary" size={14} />
                <p className="text-xs">Precio de venta</p>
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground">
                {formatCurrency(salePrice)}
              </p>
            </div>
          </div>

          {presentations.length > 0 && (
            <section className="rounded-2xl border border-default-200 bg-content1 p-5">
              <h2 className="text-sm font-bold text-foreground">
                Presentaciones
              </h2>
              <ul className="mt-3 divide-y divide-divider">
                {presentations.map((presentation) => (
                  <li
                    key={presentation._id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">
                        {presentation.name}
                      </p>
                      <p className="text-xs text-default-500">
                        Equivale a {presentation.equivalentQty}{" "}
                        {presentation.unitOfMeasure || unit}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold text-foreground">
                      {formatCurrency(presentation.price)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
