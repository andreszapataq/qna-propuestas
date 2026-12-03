import type { ClientType, PaymentTermsKey, ProposalData } from "./types";

// Valida el cuerpo de POST /api/proposals. Mismas reglas que la UI: descuento
// entre 0 y 50, plazos 30/60/90/contado. Descuento y plazo son obligatorios
// (son decisiones comerciales: no se asume un valor por defecto).

const CLIENT_TYPES: ClientType[] = ["ips", "distribuidor"];
const PAYMENT_TERMS: PaymentTermsKey[] = ["30", "60", "90", "contado"];
const MAX_TEXT = 200;

export type ParseResult =
  | { ok: true; data: ProposalData }
  | { ok: false; errors: string[] };

function text(
  body: Record<string, unknown>,
  key: string,
  errors: string[],
  required: boolean,
): string {
  const v = body[key];
  if (v === undefined || v === null || v === "") {
    if (required) errors.push(`${key} es obligatorio`);
    return "";
  }
  if (typeof v !== "string") {
    errors.push(`${key} debe ser texto`);
    return "";
  }
  const s = v.trim();
  if (required && !s) errors.push(`${key} es obligatorio`);
  if (s.length > MAX_TEXT) errors.push(`${key} supera ${MAX_TEXT} caracteres`);
  return s;
}

export function parseProposalRequest(raw: unknown): ParseResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, errors: ["el cuerpo debe ser un objeto JSON"] };
  }
  const body = raw as Record<string, unknown>;
  const errors: string[] = [];

  const type = body.type as ClientType;
  if (!CLIENT_TYPES.includes(type)) errors.push(`type debe ser uno de: ${CLIENT_TYPES.join(", ")}`);

  const institution = text(body, "institution", errors, true);
  const contactName = text(body, "contactName", errors, true);
  const contactRole = text(body, "contactRole", errors, false);
  const city = text(body, "city", errors, false);

  const discount = body.discount;
  if (typeof discount !== "number" || !Number.isFinite(discount) || discount < 0 || discount > 50) {
    errors.push("discount debe ser un número entre 0 y 50");
  }

  // Se acepta número o texto ("30" o 30) por comodidad del cliente de la API.
  const pt = String(body.paymentTermsKey ?? "") as PaymentTermsKey;
  if (!PAYMENT_TERMS.includes(pt)) {
    errors.push(`paymentTermsKey debe ser uno de: ${PAYMENT_TERMS.join(", ")}`);
  }

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      type,
      institution,
      contactName,
      contactRole,
      city,
      discount: discount as number,
      paymentTermsKey: pt,
      // No aparecen en el PDF; el envío por correo lo maneja quien llama.
      contactEmail: "",
      ccEmails: [],
    },
  };
}
