import { useState } from "react";
import { useAuth } from "@features/auth/hooks/useAuth";
import { useTeam } from "@features/team/hooks/useTeam";
import type { TeamMember } from "@shared/types";

// Members who work at a place. "" is the central deposit: members with no place.
export function sellersAtPlace(
  members: TeamMember[],
  placeId: string,
): TeamMember[] {
  return members.filter((m) => m.isActive && (m.location ?? "") === placeId);
}

// Admin only: the seller of each sale, limited to the members of the chosen place.
// Defaults to the admin's own profile when they work there, otherwise the first member.
export function useSaleSeller(placeId: string, enabled: boolean) {
  const { user } = useAuth();
  const { members } = useTeam({ enabled });
  const [chosen, setChosen] = useState<string | null>(null);
  const sellers = sellersAtPlace(members, placeId);
  const fallback = sellers.find((s) => s._id === user?._id) ?? sellers[0];
  const value = sellers.some((s) => s._id === chosen)
    ? (chosen ?? "")
    : (fallback?._id ?? "");

  return { sellers, value, setValue: setChosen };
}

// An empty value means the place has no members to pick from: send no seller so the backend records the admin.
export function sellerIdForSale(value: string): string | undefined {
  return value || undefined;
}
