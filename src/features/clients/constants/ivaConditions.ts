// Same list the API accepts (src/utils/clientFiscal.js in fint-backend).
export const IVA_CONDITIONS = [
  "Responsable Inscripto",
  "Monotributista",
  "Exento",
  "No Responsable",
  "Consumidor Final",
] as const;

export type IvaCondition = (typeof IVA_CONDITIONS)[number];
