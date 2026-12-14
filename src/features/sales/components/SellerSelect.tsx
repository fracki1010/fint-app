import type { TeamMember } from "@shared/types";

interface SellerSelectProps {
  sellers: TeamMember[];
  value: string;
  onChange: (memberId: string) => void;
  className?: string;
}

// Lets an admin record which member of the chosen place made the sale.
export function SellerSelect({
  sellers,
  value,
  onChange,
  className = "",
}: SellerSelectProps) {
  return (
    <div className={className}>
      <label
        className="mb-2 block text-sm font-semibold text-foreground"
        htmlFor="sale-seller"
      >
        Vendedor
      </label>
      <select
        className="corp-input w-full rounded-2xl px-4 py-3 text-sm text-foreground"
        id="sale-seller"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {sellers.map((m) => (
          <option key={m._id} value={m._id}>
            {m.fullName}
          </option>
        ))}
      </select>
    </div>
  );
}
