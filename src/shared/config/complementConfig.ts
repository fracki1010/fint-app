export interface ComplementConfig {
  id: string;
  name: string;
  price: number;
  features: string[];
  limits?: {
    maxUsers?: number;
    maxProducts?: number;
    maxOrdersPerMonth?: number;
  };
}

export const COMPLEMENTS: Record<string, ComplementConfig> = {
  expansion: {
    id: "expansion",
    name: "Expansión de Límites",
    price: 4000,
    features: ["unlimited_products", "unlimited_orders"],
    limits: { maxProducts: -1, maxOrdersPerMonth: -1 },
  },
  team_10: {
    id: "team_10",
    name: "Equipo de hasta 10 usuarios",
    price: 4000,
    features: ["team_management"],
    limits: { maxUsers: 10 },
  },
  team_unlimited: {
    id: "team_unlimited",
    name: "Equipo ilimitado",
    price: 8000,
    features: ["team_management"],
    limits: { maxUsers: -1 },
  },
  financiero: {
    id: "financiero",
    name: "Panel Financiero",
    price: 2000,
    features: ["financial_center"],
  },
  contabilidad: {
    id: "contabilidad",
    name: "Contabilidad",
    price: 2000,
    features: ["advanced_reports"],
  },
  bom: {
    id: "bom",
    name: "Lista de Materiales",
    price: 2000,
    features: ["bill_of_materials"],
  },
  produccion: {
    id: "produccion",
    name: "Módulo de Producción",
    price: 2000,
    features: ["recipes"],
  },
  api: {
    id: "api",
    name: "Conexión con otros sistemas",
    price: 4000,
    features: ["api_access"],
  },
  reportes: {
    id: "reportes",
    name: "Reportes Avanzados",
    price: 2000,
    features: ["advanced_reports"],
  },
  listas_precios: {
    id: "listas_precios",
    name: "Múltiples Listas de Precios",
    price: 2000,
    features: [],
  },
  multi_location: {
    id: "multi_location",
    name: "Múltiples Lugares",
    price: 2000,
    features: ["multi_location"],
  },
  centros_costo: {
    id: "centros_costo",
    name: "Centros de Costo",
    price: 2000,
    features: [],
  },
  conciliacion: {
    id: "conciliacion",
    name: "Conciliación Bancaria",
    price: 2000,
    features: ["bank_reconciliation"],
  },
  whatsapp: {
    id: "whatsapp",
    name: "Asistente por WhatsApp",
    price: 2000,
    features: ["whatsapp"],
  },
  combos: {
    id: "combos",
    name: "Combos",
    price: 2000,
    features: ["combos"],
  },
  proveedores: {
    id: "proveedores",
    name: "Proveedores y Compras",
    price: 2000,
    features: ["supplier_account"],
  },
  presupuestos: {
    id: "presupuestos",
    name: "Presupuestos",
    price: 2000,
    features: ["quotes"],
  },
  bancos: {
    id: "bancos",
    name: "Bancos y Tesorería",
    price: 2000,
    features: ["banking"],
  },
};

// Mirrors APP_BASE in fint-backend/src/config/complementConfig.js. The backend decides access.
export const APP_BASE = {
  price: 8000,
  features: ["client_account", "cash_management"],
  limits: {
    maxUsers: 1,
    maxProducts: 200,
    maxOrdersPerMonth: 500,
  },
};

/**
 * Compute total monthly price from app base + active complements.
 */
export function computeTotalPrice(complements: string[]): number {
  let total = APP_BASE.price;

  for (const compId of complements) {
    const comp = COMPLEMENTS[compId];

    if (comp?.price) {
      total += comp.price;
    }
  }

  return total;
}

/**
 * Derive enabled features from app base + active complements.
 */
export function deriveEnabledFeatures(complements: string[]): string[] {
  const set = new Set(APP_BASE.features);

  for (const compId of complements) {
    const comp = COMPLEMENTS[compId];

    if (comp?.features) {
      for (const f of comp.features) set.add(f);
    }
  }

  return [...set];
}

/**
 * Derive limits from app base + active complements.
 */
export function deriveLimits(complements: string[]) {
  const limits = { ...APP_BASE.limits };

  for (const compId of complements) {
    const comp = COMPLEMENTS[compId];

    if (comp?.limits) {
      Object.assign(limits, comp.limits);
    }
  }

  return limits;
}
