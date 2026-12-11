import type { Location } from "@features/locations/types";

interface SalePlaceSelectProps {
  sucursales: Location[];
  value: string;
  onChange: (placeId: string) => void;
  className?: string;
}

// Lets an admin choose the place whose stock a sale takes. Empty value is the central deposit.
export function SalePlaceSelect({
  sucursales,
  value,
  onChange,
  className = "",
}: SalePlaceSelectProps) {
  return (
    <div className={className}>
      <label
        className="mb-2 block text-sm font-semibold text-foreground"
        htmlFor="sale-place"
      >
        Lugar de venta
      </label>
      <select
        className="corp-input w-full rounded-2xl px-4 py-3 text-sm text-foreground"
        id="sale-place"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Depósito central</option>
        {sucursales.map((p) => (
          <option key={p._id} value={p._id}>
            {p.name}
          </option>
        ))}
      </select>
    </div>
  );
}
