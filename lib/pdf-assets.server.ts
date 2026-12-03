import { readFile } from "node:fs/promises";
import path from "node:path";
import type { PdfAssets } from "./pdf-generator";

// Logo y firma para generar el PDF en el servidor. El navegador convierte el
// SVG del logo con un canvas; en Node no hay canvas, así que se usa
// `public/qna_logo.png`, la misma imagen rasterizada a 4x (943x306).
// Los archivos entran al bundle de la función por `outputFileTracingIncludes`
// en next.config.ts.

let cached: PdfAssets | null = null;

async function toDataUrl(file: string): Promise<string | null> {
  try {
    const buf = await readFile(path.join(process.cwd(), "public", file));
    return `data:image/png;base64,${buf.toString("base64")}`;
  } catch (err) {
    console.error(`[pdf-assets] no se pudo leer ${file}:`, err instanceof Error ? err.message : err);
    return null;
  }
}

export async function getServerPdfAssets(): Promise<PdfAssets> {
  if (cached) return cached;
  const [logoPng, signaturePng] = await Promise.all([
    toDataUrl("qna_logo.png"),
    toDataUrl("victor_signature.png"),
  ]);
  const assets = { logoPng, signaturePng };
  // Solo se cachea si ambas cargaron: un fallo transitorio no deja la
  // instancia generando propuestas sin logo o sin firma.
  if (logoPng && signaturePng) cached = assets;
  return assets;
}
