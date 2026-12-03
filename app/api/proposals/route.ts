import { createHash, timingSafeEqual } from "node:crypto";
import { buildPDF, proposalFileName } from "@/lib/pdf-generator";
import { getServerPdfAssets } from "@/lib/pdf-assets.server";
import { parseProposalRequest } from "@/lib/proposal-request";

// POST /api/proposals — genera el PDF de una propuesta económica con la misma
// plantilla y lista de precios que la app. Lo usa Z-Agent (agente de WhatsApp).
//
// Auth: `Authorization: Bearer <PROPOSALS_API_SECRET>`. Sin la variable
// configurada el endpoint responde 503 (falla cerrado).
//
// Cuerpo JSON:
//   { type: "ips" | "distribuidor", institution, contactName, contactRole?,
//     city?, discount: 0-50, paymentTermsKey: "30" | "60" | "90" | "contado" }
// Respuesta: application/pdf. El nombre del archivo va en Content-Disposition
// y, codificado con encodeURIComponent, en X-Proposal-Filename.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

function digest(s: string): Buffer {
  return createHash("sha256").update(s).digest();
}

function isAuthorized(req: Request, secret: string): boolean {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return false;
  // Se comparan hashes de igual largo: timingSafeEqual exige mismo tamaño y
  // así no se filtra la longitud del secreto.
  return timingSafeEqual(digest(token), digest(secret));
}

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const secret = process.env.PROPOSALS_API_SECRET;
  if (!secret) return json(503, { error: "API de propuestas no configurada" });
  if (!isAuthorized(req, secret)) return json(401, { error: "No autorizado" });

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json(400, { error: "JSON inválido" });
  }

  const parsed = parseProposalRequest(raw);
  if (!parsed.ok) return json(400, { error: "Datos inválidos", details: parsed.errors });

  try {
    const assets = await getServerPdfAssets();
    const doc = await buildPDF(parsed.data, assets);
    const pdf = doc.output("arraybuffer");
    const fileName = proposalFileName(parsed.data);
    const encoded = encodeURIComponent(fileName);
    return new Response(pdf, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="propuesta.pdf"; filename*=UTF-8''${encoded}`,
        "X-Proposal-Filename": encoded,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[api/proposals] error generando PDF:", err instanceof Error ? err.message : err);
    return json(500, { error: "No se pudo generar el PDF" });
  }
}
