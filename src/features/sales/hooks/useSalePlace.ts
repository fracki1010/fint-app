import { useState } from "react";
import { useAuth } from "@features/auth/hooks/useAuth";
import { useLocations } from "@features/locations/hooks/useLocations";
import type { Location } from "@features/locations/types";

// Admins pick the place each sale is made from, starting at their own place (or the central deposit).
// Other users always sell from their own place, so they get no selector.
export function useSalePlace() {
  const { user } = useAuth();
  const { data: places = [] } = useLocations();
  const [chosen, setChosen] = useState<string | null>(null);
  const canPick = user?.role === "admin";
  const sucursales: Location[] = places.filter(
    (p) => p.isActive && p.kind === "sucursal",
  );

  return {
    canPick,
    sucursales,
    // "" is the central deposit.
    value: chosen ?? user?.location ?? "",
    setValue: setChosen,
  };
}
