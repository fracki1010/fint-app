// ── Equipo ────────────────────────────────────────────────────────────

export type UserRole =
  | "admin"
  | "ventas"
  | "deposito"
  | "contabilidad"
  | "lectura";

export interface TeamMember {
  _id: string;
  fullName: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
}
