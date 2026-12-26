import { Product } from "@/types/store";
import { isB2Configured, uploadMediaToB2 } from "@/lib/b2";
import { getFirestoreDb, saveMediaRecordToFirestore } from "@/lib/firestore";

export interface RawImportRow {
  brand: string;
  name: string;
  subtitle?: string;
  category?: Product["category"];
  concentration?: Product["concentration"];
  gender?: Product["gender"];
  sizeMl?: number;
  sku?: string;
  barcode?: string;
  costPrice: number;
  retailPrice?: number;
  weightOz?: number;
  stock?: number;
  imageUrl?: string;
  description?: string;
  topNotes?: string;
  heartNotes?: string;
  baseNotes?: string;
}

export interface PricingOptions {
  profitMarginUsd: number;
  includeStripeFee: boolean;
}

export function calculateSellingPrice(
  costPrice: number,
  options: PricingOptions
): {
  costPrice: number;
  targetNet: number;
  stripeFee: number;
  sellingPrice: number;
  netProfit: number;
} {
  const safeCost = Math.max(0, Number(costPrice) || 0);
  const margin = Math.max(0, Number(options.profitMarginUsd) || 0);
  const targetNet = safeCost + margin;

  if (!options.includeStripeFee) {
    const sellingPrice = Math.round(targetNet * 100) / 100;
    return {
      costPrice: safeCost,
      targetNet,
      stripeFee: 0,
      sellingPrice,
      netProfit: margin,
    };
  }

  // Gross-up para cubrir 2.9% + $0.30 de Stripe y conservar la ganancia neta exacta
  const sellingPrice = Math.round(((targetNet + 0.3) / (1 - 0.029)) * 100) / 100;
  const stripeFee = Math.round((sellingPrice * 0.029 + 0.3) * 100) / 100;
  const netProfit = Math.round((sellingPrice - stripeFee - safeCost) * 100) / 100;

  return {
    costPrice: safeCost,
    targetNet,
    stripeFee,
    sellingPrice,
    netProfit,
  };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseCsvRows(csvText: string): RawImportRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((h) => h.trim());
  const rows: RawImportRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map((v) => v.trim());
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = values[idx] || "";
    });

    const brand = record.brand || record.marca || "";
    const name = record.name || record.nombre || record.producto || "";
    const costPrice = parseFloat(
      record.costPrice || record.precio_costo || record.costo || record.price || "0"
    );
    if (!brand || !name || !Number.isFinite(costPrice) || costPrice <= 0) {
      continue;
    }

    rows.push({
      brand,
      name,
      subtitle: record.subtitle || record.subtitulo || undefined,
      category:
        ((record.category || record.categoria) as Product["category"]) ||
        "Árabes & Oud",
      concentration:
        ((record.concentration || record.concentracion) as Product["concentration"]) ||
        "Eau de Parfum",
      gender:
        ((record.gender || record.genero) as Product["gender"]) || "Unisex",
      sizeMl: parseInt(record.sizeMl || record.ml || "100", 10) || 100,
      sku: record.sku || undefined,
      barcode:
        record.barcode || record.upc || record.ean || record.codigo_barra || undefined,
      costPrice,
      retailPrice: record.retailPrice ? parseFloat(record.retailPrice) : undefined,
      weightOz: record.weightOz ? parseFloat(record.weightOz) : 14,
      stock: record.stock ? parseInt(record.stock, 10) : 20,
      imageUrl: record.imageUrl || record.imagen || undefined,
      description: record.description || record.descripcion || undefined,
      topNotes: record.topNotes || undefined,
      heartNotes: record.heartNotes || undefined,
      baseNotes: record.baseNotes || undefined,
    });
  }

  return rows;
}

async function mirrorImageToB2(imageUrl: string, slug: string): Promise<string> {
  if (!imageUrl || !isB2Configured()) {
    return imageUrl || "/images/perfume-oud-amber.jpg";
  }

  // Si ya es una ruta local o del proxy B2, la dejamos igual
  if (imageUrl.startsWith("/")) {
    return imageUrl;
  }

  try {
    const res = await fetch(imageUrl);
    if (!res.ok) return imageUrl;

    const contentType = res.headers.get("content-type") || "image/jpeg";
    if (!contentType.startsWith("image/")) return imageUrl;

    const ext = contentType.includes("png")
      ? "png"
      : contentType.includes("webp")
      ? "webp"
      : "jpg";
    const buffer = Buffer.from(await res.arrayBuffer());
    const key = `images/perfumes/${slug}-${Date.now()}.${ext}`;

    const uploaded = await uploadMediaToB2({
      key,
      body: buffer,
      contentType,
    });

    await saveMediaRecordToFirestore({
      key: uploaded.key,
      mediaType: "image",
      contentType,
      size: buffer.length,
      proxyUrl: uploaded.proxyUrl,
      productId: slug,
      createdAt: new Date().toISOString(),
    });

    return uploaded.proxyUrl;
  } catch {
    return imageUrl;
  }
}

export async function importCatalogRows(params: {
  rows: RawImportRow[];
  pricing: PricingOptions;
  uploadImagesToB2: boolean;
  dryRun: boolean;
}) {
  const { rows, pricing, uploadImagesToB2, dryRun } = params;
  const products: Product[] = [];
  const preview: Array<{
    id: string;
    brand: string;
    name: string;
    sizeMl: number;
    costPrice: number;
    stripeFee: number;
    sellingPrice: number;
    netProfit: number;
    image: string;
  }> = [];

  for (const row of rows) {
    const slug = slugify(`${row.brand}-${row.name}`);
    const sizeMl = row.sizeMl || 100;
    const priceCalc = calculateSellingPrice(row.costPrice, pricing);
    const retailPrice =
      row.retailPrice && row.retailPrice > priceCalc.sellingPrice
        ? row.retailPrice
        : Math.round(priceCalc.sellingPrice * 1.35 * 100) / 100;

    let finalImage = row.imageUrl || "/images/perfume-oud-amber.jpg";
    if (!dryRun && uploadImagesToB2 && row.imageUrl) {
      finalImage = await mirrorImageToB2(row.imageUrl, slug);
    }

    const product: Product = {
      id: slug,
      slug,
      brand: row.brand.toUpperCase(),
      name: row.name,
      subtitle: row.subtitle || `${row.concentration || "Eau de Parfum"} original`,
      category: row.category || "Árabes & Oud",
      concentration: row.concentration || "Eau de Parfum",
      gender: row.gender || "Unisex",
      rating: 4.8,
      reviewCount: 45,
      image: finalImage,
      description:
        row.description ||
        `${row.brand} ${row.name} en presentación sellada de ${sizeMl} ml.`,
      notes: {
        top: row.topNotes
          ? row.topNotes.split("|").map((s) => s.trim())
          : ["Bergamota", "Especias"],
        heart: row.heartNotes
          ? row.heartNotes.split("|").map((s) => s.trim())
          : ["Ámbar", "Maderas"],
        base: row.baseNotes
          ? row.baseNotes.split("|").map((s) => s.trim())
          : ["Oud", "Almizcle"],
      },
      longevity: "8 – 10 horas",
      sillage: "Moderada a Intensa",
      origin: "Importado Original",
      variants: [
        {
          id: `${slug}-${sizeMl}`,
          sizeMl,
          sku: row.sku || row.barcode || `${slug.slice(0, 8).toUpperCase()}-${sizeMl}`,
          barcode: row.barcode,
          price: priceCalc.sellingPrice,
          retailPrice,
          weightOz: row.weightOz || 14,
          stock: row.stock ?? 20,
        },
      ],
    };

    products.push(product);
    preview.push({
      id: product.id,
      brand: product.brand,
      name: product.name,
      sizeMl,
      costPrice: priceCalc.costPrice,
      stripeFee: priceCalc.stripeFee,
      sellingPrice: priceCalc.sellingPrice,
      netProfit: priceCalc.netProfit,
      image: finalImage,
    });
  }

  let savedToFirestore = false;
  if (!dryRun) {
    const db = getFirestoreDb();
    if (db) {
      const batch = db.batch();
      for (const product of products) {
        batch.set(db.collection("perfumes").doc(product.id), product, {
          merge: true,
        });
      }
      await batch.commit();
      savedToFirestore = true;
    }
  }

  return {
    count: products.length,
    savedToFirestore,
    preview,
  };
}
