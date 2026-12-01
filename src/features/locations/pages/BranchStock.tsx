import { Loader2 } from "lucide-react";

import { useAuth } from "@features/auth/hooks/useAuth";
import { useLocationStock } from "@features/locations/hooks/useLocationStock";

export default function BranchStockPage() {
  const { user } = useAuth();
  const { data, isLoading, isError } = useLocationStock(user?.location ?? null);

  return (
    <section className="space-y-4 p-4 lg:p-6">
      <h1 className="text-xl font-bold">Stock de mi sucursal</h1>

      {isLoading && <Loader2 className="animate-spin text-default-400" />}
      {isError && <p className="text-sm text-danger">No se pudo cargar el stock.</p>}
      {data && data.length === 0 && (
        <p className="text-sm text-default-400">Sin stock en la sucursal.</p>
      )}
      {data && data.length > 0 && (
        <ul className="divide-y divide-divider/10 rounded-xl border border-divider/10">
          {data.map((row) => (
            <li className="flex items-center justify-between gap-3 px-4 py-3" key={row.productId}>
              <span className="truncate text-sm font-medium">{row.name}</span>
              <span className="shrink-0 text-sm tabular-nums">
                {row.stock} {row.unitOfMeasure}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
