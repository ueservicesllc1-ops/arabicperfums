import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminRequestAuthenticated } from "@/lib/adminAuth";
import { isB2Configured, uploadMediaToB2 } from "@/lib/b2";
import { mergeBulkDepotCatalogToB2 } from "@/lib/bulkdepotCatalog";
import { getFirestoreDb } from "@/lib/firestore";
import { calculateSellingPrice, slugify } from "@/lib/importer";
import { savePrecioWeb } from "@/lib/preciosWeb";
import {
  FragranceCategory,
  FragranceConcentration,
  FragranceGender,
  Product,
} from "@/types/store";

interface BulkDepotProduct {
  id: number;
  title: string;
  handle: string;
  body_html?: string;
  vendor?: string;
  product_type?: string;
  variants?: Array<{
    id: number;
    price: string;
    sku?: string;
    grams?: number;
  }>;
  images?: Array<{ src: string }>;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function inferSizeMl(title: string): number {
  const mlMatch = title.match(/(\d{2,3})\s*ml/i);
  if (mlMatch) return parseInt(mlMatch[1], 10);
  const ozMatch = title.match(/(\d+(?:\.\d+)?)\s*(?:fl\.?\s*)?oz/i);
  if (ozMatch) {
    const oz = parseFloat(ozMatch[1]);
    if (oz >= 6) return 200;
    if (oz >= 4) return 125;
    if (oz >= 3) return 100;
    if (oz >= 2) return 75;
    return 50;
  }
  return 100;
}

function inferGender(title: string): FragranceGender {
  const lower = title.toLowerCase();
  if (lower.includes("unisex")) return "Unisex";
  if (lower.includes("women") || lower.includes("her") || lower.includes("femme")) {
    return "Mujer";
  }
  if (lower.includes("men") || lower.includes("him") || lower.includes("homme")) {
    return "Hombre";
  }
  return "Unisex";
}

function inferCategory(vendor: string, title: string): FragranceCategory {
  const lower = `${vendor} ${title}`.toLowerCase();
  if (lower.includes("gift set") || lower.includes("set")) return "Sets de Regalo";
  if (
    lower.includes("lattafa") ||
    lower.includes("armaf") ||
    lower.includes("rasasi") ||
    lower.includes("afnan") ||
    lower.includes("al haramain") ||
    lower.includes("oud") ||
    lower.includes("bharara")
  ) {
    return "Árabes & Oud";
  }
  return "Diseñador";
}

function inferConcentration(title: string): FragranceConcentration {
  const lower = title.toLowerCase();
  if (lower.includes("extrait")) return "Extrait de Parfum";
  if (lower.includes("edt") || lower.includes("toilette")) return "Eau de Toilette";
  if (lower.includes("oil") || lower.includes("attar")) return "Attar / Aceite";
  return "Eau de Parfum";
}

async function mirrorBulkDepotImageToB2(
  srcUrl: string,
  docId: string
): Promise<string> {
  if (!srcUrl || !isB2Configured()) return srcUrl;
  try {
    const res = await fetch(srcUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return srcUrl;
    const contentType = res.headers.get("content-type") || "image/jpeg";
    if (!contentType.startsWith("image/")) return srcUrl;
    const ext = contentType.includes("png")
      ? "png"
      : contentType.includes("webp")
      ? "webp"
      : "jpg";
    const buffer = Buffer.from(await res.arrayBuffer());
    const uploaded = await uploadMediaToB2({
      key: `images/perfumes/${docId}.${ext}`,
      body: buffer,
      contentType,
    });
    return uploaded.proxyUrl;
  } catch {
    return srcUrl;
  }
}

export async function POST(req: NextRequest) {
  if (!(await isAdminRequestAuthenticated())) {
    return NextResponse.json(
      { error: "No autorizado. Ingresa el PIN de administrador." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const page = Math.max(1, Number(body.page || 1));
    const limit = 50;

    const res = await fetch(
      `https://www.bulkdepotusa.com/products.json?limit=${limit}&page=${page}`,
      {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(15000),
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: "No se pudo consultar BulkDepotUSA." },
        { status: 502 }
      );
    }

    const data = await res.json();
    const rawProducts: BulkDepotProduct[] = data.products || [];

    const validRaw = rawProducts.filter(
      (p) =>
        p.title &&
        p.variants?.[0]?.price &&
        parseFloat(p.variants[0].price) > 0 &&
        p.images?.[0]?.src
    );

    const mappedProducts: Product[] = [];
    const batchSize = 10;

    for (let i = 0; i < validRaw.length; i += batchSize) {
      const chunk = validRaw.slice(i, i + batchSize);
      const processed = await Promise.all(
        chunk.map(async (bp) => {
          const docId = `bd-${bp.id}`;
          const brand = (bp.vendor || "ARABIC PERFUMS").trim().toUpperCase();
          const costPrice = parseFloat(bp.variants![0].price);
          const pricing = calculateSellingPrice(costPrice, {
            profitMarginUsd: 5.0,
            includeStripeFee: true,
          });
          const sizeMl = inferSizeMl(bp.title);
          const b2ProxyUrl = await mirrorBulkDepotImageToB2(
            bp.images![0].src,
            docId
          );

          await savePrecioWeb(docId, pricing.sellingPrice);

          const product: Product = {
            id: docId,
            slug: `${slugify(`${brand}-${bp.title}`)}-${String(bp.id).slice(-5)}`,
            brand,
            name: bp.title,
            subtitle: `${inferConcentration(bp.title)} · Original sellado`,
            category: inferCategory(brand, bp.title),
            concentration: inferConcentration(bp.title),
            gender: inferGender(bp.title),
            rating: 4.8,
            reviewCount: 35,
            image: b2ProxyUrl,
            badge: "Nuevo",
            isBestSeller: false,
            description:
              stripHtml(bp.body_html || "") ||
              `${bp.title} en presentación original sellada.`,
            notes: {
              top: ["Bergamota", "Especias"],
              heart: ["Ámbar", "Maderas"],
              base: ["Oud", "Almizcle"],
            },
            longevity: "8 – 10 horas",
            sillage: "Moderada a Intensa",
            origin: "Importado Original",
            variants: [
              {
                id: `${docId}-${sizeMl}`,
                sizeMl,
                sku: bp.variants?.[0]?.sku || `BD-${bp.id}`,
                price: pricing.sellingPrice,
                retailPrice: Math.round(pricing.sellingPrice * 1.35 * 100) / 100,
                weightOz: sizeMl >= 150 ? 22 : sizeMl >= 100 ? 15 : 11,
                stock: 20,
              },
            ],
          };

          return product;
        })
      );
      mappedProducts.push(...processed);
    }

    const totalInB2 = await mergeBulkDepotCatalogToB2(mappedProducts);

    let savedToFirestore = false;
    const db = getFirestoreDb();
    if (db && mappedProducts.length > 0) {
      const batch = db.batch();
      for (const prod of mappedProducts) {
        batch.set(
          db.collection("perfumes").doc(prod.id),
          {
            ...prod,
            preciosweb: prod.variants[0]?.price,
            imageUrl: prod.image,
            source: "bulkdepotusa",
          },
          { merge: true }
        );
      }
      await batch.commit();
      savedToFirestore = true;
    }

    revalidatePath("/");
    revalidatePath("/catalogo");

    return NextResponse.json({
      ok: true,
      page,
      importedCount: mappedProducts.length,
      totalInB2,
      savedToFirestore,
      hasMore: rawProducts.length === limit,
      sample: mappedProducts.slice(0, 3).map((p) => ({
        brand: p.brand,
        name: p.name,
        price: p.variants[0]?.price,
      })),
    });
  } catch (error) {
    console.error("Sync BulkDepotUSA error:", error);
    return NextResponse.json(
      { error: "Error al sincronizar lote de BulkDepotUSA." },
      { status: 500 }
    );
  }
}
