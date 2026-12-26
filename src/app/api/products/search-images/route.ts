import { NextRequest, NextResponse } from "next/server";
import { isAdminRequestAuthenticated } from "@/lib/adminAuth";

export async function GET(req: NextRequest) {
  try {
    if (!(await isAdminRequestAuthenticated())) {
      return NextResponse.json(
        { error: "No autorizado. Ingresa el PIN de administrador." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const rawQuery = (searchParams.get("q") || "").trim();
    if (!rawQuery) {
      return NextResponse.json(
        { error: "Falta el parámetro de búsqueda 'q'." },
        { status: 400 }
      );
    }

    // Limpiar texto ruidoso de tamaños para mejorar precisión de búsqueda
    const cleaned = rawQuery
      .replace(/\b\d+(\.\d+)?\s*(fl\.?\s*oz|ml)\b/gi, "")
      .replace(/\bfor\s+(men|women|unisex)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();

    const searchQuery = `${cleaned} perfume bottle`;
    const bingUrl = `https://www.bing.com/images/async?q=${encodeURIComponent(
      searchQuery
    )}&async=content&first=1&count=12`;

    const res = await fetch(bingUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "No se pudo consultar imágenes en internet." },
        { status: 502 }
      );
    }

    const html = await res.text();
    const rawMatches = [
      ...html.matchAll(/murl&quot;:&quot;(https?:\/\/[^&]+?)&quot;/g),
    ].map((m) => m[1]);

    const uniqueImages = Array.from(new Set(rawMatches)).slice(0, 8);

    return NextResponse.json({
      query: searchQuery,
      images: uniqueImages,
    });
  } catch (error) {
    console.error("Search images error:", error);
    return NextResponse.json(
      { error: "Error al buscar imágenes en internet." },
      { status: 500 }
    );
  }
}
