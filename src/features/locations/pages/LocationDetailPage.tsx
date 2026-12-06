import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Boxes,
  ChevronRight,
  Layers,
  MapPin,
  Search,
} from "lucide-react";
import { useAuth } from "@features/auth/hooks/useAuth";
import {
  useLocationStockPage,
  useLocations,
} from "@features/locations/hooks/useLocations";

const PAGE_SIZE = 25;
const SEARCH_DELAY_MS = 300;

const KIND_LABELS = { deposito: "Depósito", sucursal: "Sucursal" } as const;

// Stock of one place. Search and paging run on the server, so large catalogs stay light.
// A sucursal can open each product; the owner keeps the full product panel elsewhere.
export default function LocationDetailPage() {
  const { locationId = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canOpenProduct = user?.role === "sucursal";

  const { data: locations = [], isLoading: locationsLoading } = useLocations();
  const location = locations.find((l) => l._id === locationId) ?? null;

  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);

  // Wait for a pause in typing before asking the server again.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(query.trim());
      setPage(1);
    }, SEARCH_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [query]);

  const {
    data,
    isLoading: stockLoading,
    isError,
    isFetching,
  } = useLocationStockPage(locationId || null, {
    q: term,
    page,
    limit: PAGE_SIZE,
  });

  const rows = data?.items ?? [];
  const currentPage = data?.page ?? page;
  const pageCount = data?.pages ?? 1;

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button
          aria-label="Volver a lugares"
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-default-200 text-default-500 transition hover:bg-default-100"
          type="button"
          onClick={() => navigate("/locations")}
        >
          <ArrowLeft size={16} />
        </button>
        <p className="section-kicker">Stock por lugar</p>
      </div>

      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <MapPin size={20} />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold text-foreground">
              {location?.name ??
                (locationsLoading ? "Cargando..." : "Lugar no encontrado")}
            </h1>
            {location && (
              <p className="mt-0.5 truncate text-sm text-default-500">
                {KIND_LABELS[location.kind]}
                {location.address && ` · ${location.address}`}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-2xl border border-default-200 bg-content1 p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-content2 text-primary">
            <Layers size={16} />
          </div>
          <div>
            <p className="text-xs text-default-500">Productos con stock</p>
            <p className="text-xl font-bold text-foreground">
              {data?.totalProducts ?? 0}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-default-200 bg-content1 p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-content2 text-primary">
            <Boxes size={16} />
          </div>
          <div>
            <p className="text-xs text-default-500">Unidades totales</p>
            <p className="text-xl font-bold text-foreground">
              {data?.totalUnits ?? 0}
            </p>
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-default-400"
            size={16}
          />
          <input
            className="w-full rounded-xl border border-divider bg-content1 py-2.5 pl-9 pr-3 text-sm text-foreground focus:border-primary focus:outline-none"
            placeholder="Buscar producto por nombre"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {isError ? (
          <p className="text-sm text-danger">
            No se pudo cargar el stock de este lugar.
          </p>
        ) : stockLoading ? (
          <p className="text-sm text-default-500">Cargando stock...</p>
        ) : rows.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-default-200 p-6 text-center text-sm text-default-500">
            {term
              ? "Ningún producto coincide con la búsqueda."
              : "No hay stock en este lugar."}
          </p>
        ) : (
          <div
            className={`space-y-2 transition-opacity ${isFetching ? "opacity-60" : ""}`}
          >
            {rows.map((row) => {
              const outOfStock = row.stock <= 0;
              const content = (
                <>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-sm font-bold text-primary">
                    {row.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {row.name}
                    </p>
                    <span
                      className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        outOfStock
                          ? "bg-danger/10 text-danger"
                          : "bg-success/10 text-success"
                      }`}
                    >
                      {outOfStock ? "Sin stock" : "Disponible"}
                    </span>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-base font-bold text-foreground">
                      {row.stock}
                    </p>
                    <p className="text-[11px] text-default-500">
                      {row.unitOfMeasure}
                    </p>
                  </div>
                  {canOpenProduct && (
                    <ChevronRight
                      className="shrink-0 text-default-400"
                      size={16}
                    />
                  )}
                </>
              );

              const cardClass =
                "flex w-full items-center gap-3 rounded-2xl border border-default-200 bg-content1 p-3 text-left";

              return canOpenProduct ? (
                <button
                  key={row.productId}
                  className={`${cardClass} transition hover:border-primary/40 hover:bg-content2 active:scale-[0.99]`}
                  type="button"
                  onClick={() =>
                    navigate(
                      `/locations/${locationId}/products/${row.productId}`,
                    )
                  }
                >
                  {content}
                </button>
              ) : (
                <div key={row.productId} className={cardClass}>
                  {content}
                </div>
              );
            })}

            {pageCount > 1 && (
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  className="rounded-xl border border-divider px-3 py-1.5 text-sm font-semibold text-foreground transition hover:bg-content2 disabled:opacity-40"
                  disabled={currentPage === 1}
                  type="button"
                  onClick={() => setPage(currentPage - 1)}
                >
                  Anterior
                </button>
                <span className="text-xs text-default-500">
                  Página {currentPage} de {pageCount} · {data?.total ?? 0}{" "}
                  productos
                </span>
                <button
                  className="rounded-xl border border-divider px-3 py-1.5 text-sm font-semibold text-foreground transition hover:bg-content2 disabled:opacity-40"
                  disabled={currentPage === pageCount}
                  type="button"
                  onClick={() => setPage(currentPage + 1)}
                >
                  Siguiente
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
