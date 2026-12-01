export type UserRole =
  | "admin"
  | "ventas"
  | "deposito"
  | "contabilidad"
  | "lectura";

export interface TenantInfo {
  _id: string;
  name: string;
  plan: string;
  complements: string[];
  status: string;
  limits: {
    maxUsers: number;
    maxProducts: number;
    maxOrdersPerMonth: number;
  };
  enabledFeatures: string[];
  experienceMode: "simple" | "intermediate" | "full";
  usage: {
    currentUsers: number;
    currentProducts: number;
    ordersThisMonth: number;
  };
  trialEndsAt?: string;
}

export interface AuthUser {
  _id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  isSuperAdmin?: boolean;
  // Set for a user tied to one branch: sees only that branch's stock and sales.
  location?: string | null;
  tenant?: TenantInfo;
}

export interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}
