import { NextRequest, NextResponse } from "next/server";
import { getObjectFromB2, headObjectFromB2, isB2Configured } from "@/lib/b2";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range, Content-Type, Authorization",
  "Access-Control-Expose-Headers":
    "Content-Length, Content-Range, Accept-Ranges, ETag",
};

function sanitizeKey(segments: string[]): string | null {
  if (!segments || segments.length === 0) return null;
  const cleaned = segments.map((s) => decodeURIComponent(s));
  if (cleaned.some((s) => s === ".." || s.includes(".."))) return null;
  return cleaned.join("/");
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function HEAD(
  _req: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  if (!isB2Configured()) {
    return NextResponse.json(
      { error: "Backblaze B2 no configurado" },
      { status: 503, headers: CORS_HEADERS }
    );
  }

  const { key } = await context.params;
  const objectKey = sanitizeKey(key);
  if (!objectKey) {
    return NextResponse.json(
      { error: "Clave de archivo inválida" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  try {
    const head = await headObjectFromB2(objectKey);
    const headers = new Headers(CORS_HEADERS);
    if (head.ContentType) headers.set("Content-Type", head.ContentType);
    if (head.ContentLength !== undefined) {
      headers.set("Content-Length", String(head.ContentLength));
    }
    headers.set("Accept-Ranges", "bytes");
    if (head.ETag) headers.set("ETag", head.ETag);
    headers.set("Cache-Control", "public, max-age=31536000, immutable");

    return new NextResponse(null, { status: 200, headers });
  } catch {
    return NextResponse.json(
      { error: "Archivo no encontrado en Backblaze B2" },
      { status: 404, headers: CORS_HEADERS }
    );
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  if (!isB2Configured()) {
    return NextResponse.json(
      { error: "Backblaze B2 no configurado" },
      { status: 503, headers: CORS_HEADERS }
    );
  }

  const { key } = await context.params;
  const objectKey = sanitizeKey(key);
  if (!objectKey) {
    return NextResponse.json(
      { error: "Clave de archivo inválida" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const rangeHeader = req.headers.get("range");

  try {
    const s3Res = await getObjectFromB2(objectKey, rangeHeader);
    if (!s3Res.Body) {
      return NextResponse.json(
        { error: "Archivo vacío o no disponible" },
        { status: 404, headers: CORS_HEADERS }
      );
    }

    const headers = new Headers(CORS_HEADERS);
    headers.set(
      "Content-Type",
      s3Res.ContentType || "application/octet-stream"
    );
    headers.set("Accept-Ranges", "bytes");
    if (s3Res.ContentLength !== undefined) {
      headers.set("Content-Length", String(s3Res.ContentLength));
    }
    if (s3Res.ContentRange) {
      headers.set("Content-Range", s3Res.ContentRange);
    }
    if (s3Res.ETag) {
      headers.set("ETag", s3Res.ETag);
    }
    headers.set("Cache-Control", "public, max-age=31536000, immutable");

    const stream = s3Res.Body.transformToWebStream();
    const status = rangeHeader && s3Res.ContentRange ? 206 : 200;

    return new NextResponse(stream, { status, headers });
  } catch (err) {
    console.error("B2 proxy error:", err);
    return NextResponse.json(
      { error: "No se pudo obtener el archivo desde Backblaze B2" },
      { status: 404, headers: CORS_HEADERS }
    );
  }
}
