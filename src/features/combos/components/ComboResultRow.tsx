import type { Combo } from "@shared/types";

interface ComboResultRowProps {
  combo: Combo;
  // Formatted price, omitted where prices are hidden (sucursal sales).
  price?: string;
  onAdd: (combo: Combo) => void;
}

// A combo in a product search dropdown. Adds on mouse down, like the product rows, so the search does not blur first.
export function ComboResultRow({ combo, price, onAdd }: ComboResultRowProps) {
  return (
    <div
      className="flex w-full cursor-pointer items-center justify-between px-4 py-3 hover:bg-content2/60"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onAdd(combo);
        }
      }}
      onMouseDown={() => onAdd(combo)}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">
          {combo.name}
        </p>
        <p className="text-xs text-default-500">
          Combo · {combo.components.length} productos
        </p>
      </div>
      {price && (
        <p className="ml-3 shrink-0 text-sm font-bold tabular-nums text-primary">
          {price}
        </p>
      )}
    </div>
  );
}
