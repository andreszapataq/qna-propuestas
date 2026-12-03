import type { PaymentTermsKey } from "./types";

const MONTHS_ES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

export const fmt = (n: number): string => "$ " + n.toLocaleString("es-CO");

// Fecha de hoy en Colombia (UTC-5, sin horario de verano). Se calcula con
// desfase fijo y no con la zona del proceso: en el servidor (Vercel corre en
// UTC) la fecha local adelantaría un día entre las 7 pm y medianoche.
export const todayStr = (): string => {
  const d = new Date(Date.now() - 5 * 60 * 60 * 1000);
  return `Cali, ${d.getUTCDate()} de ${MONTHS_ES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
};

const PAYMENT_LABELS: Record<PaymentTermsKey, string> = {
  "30": "pago a 30 días del valor de la Orden",
  "60": "pago a 60 días del valor de la Orden",
  "90": "pago a 90 días del valor de la Orden",
  contado: "pago de contado",
};

export const ptLabel = (k: PaymentTermsKey): string =>
  PAYMENT_LABELS[k] ?? PAYMENT_LABELS["30"];

// Texto que sigue al nombre de la institución en la tabla de precios (pág. 2).
export const priceTableNote = (k: PaymentTermsKey): string =>
  k === "contado"
    ? "primera compra de contado. Plazos de 30 y 60 días sujetos a estudio crediticio."
    : `por ${ptLabel(k)}.`;

// Nombre de la institución, normalizado para mostrar en la propuesta.
export const formatInstitution = (s: string): string => (s || "").toUpperCase();

export const cleanFileName = (s: string): string =>
  (s || "")
    .replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ\s.]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export const discountedPrice = (price: number, discount: number): number =>
  Math.round(price * (1 - discount / 100));
