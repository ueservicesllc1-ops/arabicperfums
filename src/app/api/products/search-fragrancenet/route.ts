import { NextRequest, NextResponse } from "next/server";
import { isAdminRequestAuthenticated } from "@/lib/adminAuth";
import { calculateSellingPrice } from "@/lib/importer";

interface StoreSearchSource {
  name: string;
  host: string;
}

const US_FRAGRANCE_STORES: StoreSearchSource[] = [
  { name: "BulkDepotUSA", host: "www.bulkdepotusa.com" },
  { name: "ThePerfumeBox", host: "theperfumebox.com" },
  { name: "IntenseOud", host: "intenseoud.com" },
  { name: "TripleTraders", host: "tripletraders.com" },
  { name: "OudStore", host: "www.oudstore.com" },
  { name: "AuraFragrance", host: "www.aurafragrance.com" },
];

interface ShopifySuggestProduct {
  title?: string;
  price?: string;
  url?: string;
}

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

    const cleaned = rawQuery
      .replace(/\b\d+(\.\d+)?\s*(fl\.?\s*oz|ml)\b/gi, "")
      .replace(/\bfor\s+(men|women|unisex)\b/gi, "")
      .replace(/\([^)]*\)/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const directSearchUrl = `https://www.fragrancenet.com/search/${encodeURIComponent(
      cleaned
    )}`;

    const keywords = cleaned
      .toLowerCase()
      .split(" ")
      .filter((w) => w.length >= 3);

    const storeMatches = await Promise.all(
      US_FRAGRANCE_STORES.map(async (store) => {
        try {
          const url = `https://${store.host}/search/suggest.json?q=${encodeURIComponent(
            cleaned
          )}&resources[type]=product&resources[limit]=4`;
          const res = await fetch(url, {
            headers: { "User-Agent": "Mozilla/5.0" },
            signal: AbortSignal.timeout(3500),
          });
          if (!res.ok) return [];
          const data = await res.json();
          const products: ShopifySuggestProduct[] =
            data?.resources?.results?.products || [];

          return products
            .map((p) => {
              const title = (p.title || "").trim();
              const price = parseFloat(p.price || "0");
              if (!title || !Number.isFinite(price) || price < 10) return null;

              const lowerTitle = title.toLowerCase();
              const matchCount = keywords.filter((kw) =>
                lowerTitle.includes(kw)
              ).length;
              if (matchCount < Math.min(2, keywords.length)) return null;

              return {
                store: store.name,
                title,
                fragrancenetPrice: Math.round(price * 100) / 100,
                suggestedWebPrice: calculateSellingPrice(price, {
                  profitMarginUsd: 5.0,
                  includeStripeFee: true,
                }).sellingPrice,
                productUrl: p.url
                  ? `https://${store.host}${p.url}`
                  : undefined,
              };
            })
            .filter((x): x is NonNullable<typeof x> => x !== null);
        } catch {
          return [];
        }
      })
    );

    const flat = storeMatches.flat().slice(0, 6);

    return NextResponse.json({
      query: cleaned,
      results: flat,
      url: null,
      directSearchUrl,
    });
  } catch (error) {
    console.error("Search market prices error:", error);
    return NextResponse.json(
      { error: "No se pudieron consultar precios en línea." },
      { status: 500 }
    );
  }
}
