import { PERFUMES } from "@/data/perfumes";
import { isB2Configured, listMediaFromB2 } from "@/lib/b2";
import { getBulkDepotCatalogFromB2 } from "@/lib/bulkdepotCatalog";
import { calculateSellingPrice, slugify } from "@/lib/importer";
import { getPreciosWebMap } from "@/lib/preciosWeb";
import {
  FragranceCategory,
  FragranceConcentration,
  FragranceGender,
  Product,
} from "@/types/store";

interface FirestoreValue {
  stringValue?: string;
  doubleValue?: number;
  integerValue?: string;
  booleanValue?: boolean;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
}

interface FirestoreDoc {
  name: string;
  fields?: Record<string, FirestoreValue>;
}

const ARABIC_BRANDS = new Set([
  "ARMAF",
  "LATTAFA",
  "AL HARAMAIN",
  "RASASI",
  "AFNAN",
  "SWISS ARABIAN",
  "AJMAL",
  "ARD AL ZAAFARAN",
  "MAISON ALHAMBRA",
  "FRAGRANCE WORLD",
  "ZIMAYA",
  "KHADLAJ",
  "ORIENTICA",
  "DUMONT",
  "REYANSH",
]);

const NICHE_BRANDS = new Set([
  "CREED",
  "INITIO",
  "INITIO PARFUMS PRIVÉS",
  "TOM FORD",
  "XERJOFF",
  "PARFUMS DE MARLY",
  "MAISON FRANCIS KURKDJIAN",
  "MANCERA",
  "MONTALE",
  "AMOUAGE",
  "BYREDO",
  "LE LABO",
  "NISHANE",
  "BOND NO. 9",
  "KILIAN",
]);

function str(field?: FirestoreValue): string {
  return field?.stringValue?.trim() || "";
}

function num(field?: FirestoreValue): number {
  if (!field) return 0;
  if (typeof field.doubleValue === "number") return field.doubleValue;
  if (field.integerValue !== undefined) return Number(field.integerValue) || 0;
  return 0;
}

function strArray(field?: FirestoreValue): string[] {
  const vals = field?.arrayValue?.values || [];
  return vals.map((v) => str(v)).filter(Boolean);
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function inferCategory(
  brandUpper: string,
  name: string,
  family: string
): FragranceCategory {
  const lowerName = name.toLowerCase();
  const lowerFam = family.toLowerCase();

  if (lowerName.includes("gift set") || lowerName.includes("set(") || lowerName.includes("set ")) {
    return "Sets de Regalo";
  }
  if (ARABIC_BRANDS.has(brandUpper) || lowerName.includes("oud")) {
    return "Árabes & Oud";
  }
  if (NICHE_BRANDS.has(brandUpper)) {
    return "Nicho";
  }
  if (lowerFam.includes("floral") || lowerFam.includes("ámbar") || lowerFam.includes("amber")) {
    return "Florales & Ámbar";
  }
  if (lowerFam.includes("especi") || lowerFam.includes("oriental")) {
    return "Orientales & Especiados";
  }
  return "Diseñador";
}

function normalizeConcentration(raw: string): FragranceConcentration {
  const lower = raw.toLowerCase();
  if (lower.includes("extrait") || lower.includes("parfum") && !lower.includes("eau")) {
    return "Extrait de Parfum";
  }
  if (lower.includes("toilette") || lower.includes("edt")) {
    return "Eau de Toilette";
  }
  if (lower.includes("oil") || lower.includes("attar") || lower.includes("aceite")) {
    return "Attar / Aceite";
  }
  return "Eau de Parfum";
}

function normalizeGender(raw: string, name: string): FragranceGender {
  const lower = `${raw} ${name}`.toLowerCase();
  if (lower.includes("unisex")) return "Unisex";
  if (lower.includes("women") || lower.includes("mujer") || lower.includes("femme") || lower.includes("for her")) {
    return "Mujer";
  }
  if (lower.includes("men") || lower.includes("hombre") || lower.includes("homme") || lower.includes("for him")) {
    return "Hombre";
  }
  return "Unisex";
}

function inferSizeMl(name: string): number {
  const mlMatch = name.match(/(\d{2,3})\s*ml/i);
  if (mlMatch) return parseInt(mlMatch[1], 10);

  const ozMatch = name.match(/(\d+(?:\.\d+)?)\s*(?:fl\.?\s*)?oz/i);
  if (ozMatch) {
    const oz = parseFloat(ozMatch[1]);
    if (oz >= 6) return 200;
    if (oz >= 4) return 125;
    if (oz >= 3) return 100;
    if (oz >= 2.2) return 75;
    if (oz >= 1.5) return 50;
    return 30;
  }
  return 100;
}

export interface MissingPhotoProduct {
  id: string;
  brand: string;
  name: string;
  sku: string;
  costPrice: number;
  reason?: string;
}

function mapFirestoreDocToProduct(
  doc: FirestoreDoc,
  b2PhotoMap?: Map<string, string>,
  preciosWebMap?: Record<string, number>
): {
  product: Product | null;
  missingPrecioWeb: Product | null;
  missingPhoto: MissingPhotoProduct | null;
} {
  const f = doc.fields;
  if (!f) return { product: null, missingPrecioWeb: null, missingPhoto: null };

  if (f.isActive?.booleanValue === false) {
    return { product: null, missingPrecioWeb: null, missingPhoto: null };
  }

  const name = str(f.name);
  const brandRaw = str(f.brand) || "ARABIC PERFUMS";
  const brand = brandRaw.toUpperCase();
  const costPrice = num(f.price) || num(f.cost);

  if (!name || costPrice <= 0) {
    return { product: null, missingPrecioWeb: null, missingPhoto: null };
  }

  const docId = doc.name.split("/").pop() || slugify(`${brand}-${name}`);
  const sku = str(f.sku) || str(f.barcode) || docId.slice(0, 10).toUpperCase();
  const b2OverrideUrl = b2PhotoMap?.get(docId);
  const rawImageUrl =
    b2OverrideUrl || str(f.imageUrl) || strArray(f.images)[0];
  const hasValidUrl =
    Boolean(rawImageUrl) &&
    (rawImageUrl.startsWith("http://") ||
      rawImageUrl.startsWith("https://") ||
      rawImageUrl.startsWith("/"));

  if (!hasValidUrl) {
    return {
      product: null,
      missingPrecioWeb: null,
      missingPhoto: {
        id: docId,
        brand,
        name,
        sku,
        costPrice,
      },
    };
  }

  const slug = `${slugify(`${brand}-${name}`)}-${docId.slice(0, 6).toLowerCase()}`;

  // Regla de negocio: solo se publican los que tienen preciosweb configurado
  const pricing = calculateSellingPrice(costPrice, {
    profitMarginUsd: 5.0,
    includeStripeFee: true,
  });
  const customPrecioWeb =
    preciosWebMap?.[docId] || num(f.preciosweb) || 0;
  const hasPrecioWeb = customPrecioWeb > 0;
  const finalSellingPrice = hasPrecioWeb
    ? customPrecioWeb
    : pricing.sellingPrice;

  const rawOriginal = num(f.originalPrice);
  const retailPrice =
    rawOriginal > finalSellingPrice
      ? Math.round((rawOriginal + 10) * 100) / 100
      : Math.round(finalSellingPrice * 1.32 * 100) / 100;

  const sizeMl = inferSizeMl(name);
  const barcode = str(f.barcode) || undefined;
  const imageUrl = rawImageUrl;
  const family = str(f.olfactoryFamily);
  const salesPitch = str(f.salesPitch);
  const cleanDesc = stripHtml(str(f.description));

  const notesFields = f.notes?.mapValue?.fields;
  const top = strArray(notesFields?.top);
  const heart = strArray(notesFields?.middle);
  const base = strArray(notesFields?.base);
  const accords = strArray(f.mainAccords);

  const isArabic = ARABIC_BRANDS.has(brand);

  const builtProduct: Product = {
    id: docId,
    slug,
    brand,
    name,
    subtitle: salesPitch || accords.slice(0, 3).join(", ") || `${brandRaw} Original`,
    category: inferCategory(brand, name, family),
    concentration: normalizeConcentration(str(f.concentration)),
    gender: normalizeGender(str(f.gender), name),
    rating: 4.8,
    reviewCount: 42 + (docId.charCodeAt(0) % 120),
    image: imageUrl,
    badge: str(f.dupeBrand) ? `Estilo ${str(f.dupeBrand)}` : isArabic ? "Árabe" : undefined,
    isBestSeller: isArabic || finalSellingPrice < 85,
    description:
      cleanDesc ||
      salesPitch ||
      `${brandRaw} ${name} en presentación sellada de origen.`,
    notes: {
      top: top.length ? top : accords.slice(0, 2).length ? accords.slice(0, 2) : ["Cítricos", "Especias"],
      heart: heart.length ? heart : accords.slice(2, 4).length ? accords.slice(2, 4) : ["Notas Florales", "Ámbar"],
      base: base.length ? base : accords.slice(4, 6).length ? accords.slice(4, 6) : ["Maderas", "Almizcle"],
    },
    longevity: str(f.longevity) || "8 – 10 horas",
    sillage: "Moderada a Intensa",
    origin: isArabic ? "Emiratos Árabes Unidos" : "Importado Original",
    variants: [
      {
        id: `${docId}-${sizeMl}`,
        sizeMl,
        sku,
        barcode,
        price: finalSellingPrice,
        retailPrice,
        weightOz: sizeMl >= 150 ? 22 : sizeMl >= 100 ? 15 : 11,
        stock: 20,
      },
    ],
  };

  if (!hasPrecioWeb) {
    return {
      product: null,
      missingPrecioWeb: builtProduct,
      missingPhoto: null,
    };
  }

  return {
    missingPhoto: null,
    missingPrecioWeb: null,
    product: builtProduct,
  };
}

export async function getCatalogAndMissingPhotos(options?: {
  bypassCache?: boolean;
}): Promise<{
  products: Product[];
  missingPrecioWeb: Product[];
  missingPhotos: MissingPhotoProduct[];
  source: "firestore" | "local";
}> {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const apiKey = process.env.FIREBASE_WEB_API_KEY;

  if (!projectId || !apiKey || projectId.includes("reemplaza")) {
    return {
      products: PERFUMES,
      missingPrecioWeb: [],
      missingPhotos: [],
      source: "local",
    };
  }

  try {
    const allDocs: FirestoreDoc[] = [];
    let pageToken: string | undefined;

    for (let page = 0; page < 20; page++) {
      const url = new URL(
        `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/perfumes`
      );
      url.searchParams.set("pageSize", "100");
      url.searchParams.set("key", apiKey);
      if (pageToken) {
        url.searchParams.set("pageToken", pageToken);
      }

      const res = await fetch(
        url.toString(),
        options?.bypassCache ? { cache: "no-store" } : { next: { revalidate: 300 } }
      );
      if (!res.ok) break;

      const data = await res.json();
      if (Array.isArray(data.documents)) {
        allDocs.push(...data.documents);
      }
      if (!data.nextPageToken) break;
      pageToken = data.nextPageToken;
    }

    // Cargar fotos, preciosweb y catálogo BulkDepotUSA guardados en Backblaze B2
    const b2PhotoMap = new Map<string, string>();
    let preciosWebMap: Record<string, number> = {};
    let bulkDepotProducts: Product[] = [];
    if (isB2Configured()) {
      try {
        const [b2Files, pwMap, bdProds] = await Promise.all([
          listMediaFromB2("images/perfumes/"),
          getPreciosWebMap(),
          getBulkDepotCatalogFromB2(),
        ]);
        preciosWebMap = pwMap;
        bulkDepotProducts = bdProds;
        for (const file of b2Files) {
          const filename = file.key.split("/").pop() || "";
          const base = filename.split(".")[0];
          const prodId = base.replace(/-\d{10,}$/, "");
          if (prodId) {
            b2PhotoMap.set(prodId, file.proxyUrl);
          }
        }
      } catch {
        // Ignorar si B2 falla temporalmente
      }
    }

    const products: Product[] = [];
    const missingPrecioWeb: Product[] = [];
    const missingPhotos: MissingPhotoProduct[] = [];
    const seenIds = new Set<string>();

    for (const doc of allDocs) {
      const mapped = mapFirestoreDocToProduct(doc, b2PhotoMap, preciosWebMap);
      if (mapped.product) {
        products.push(mapped.product);
        seenIds.add(mapped.product.id);
      }
      if (mapped.missingPrecioWeb) {
        missingPrecioWeb.push(mapped.missingPrecioWeb);
        seenIds.add(mapped.missingPrecioWeb.id);
      }
      if (mapped.missingPhoto) {
        missingPhotos.push(mapped.missingPhoto);
        seenIds.add(mapped.missingPhoto.id);
      }
    }

    for (const bdProd of bulkDepotProducts) {
      if (seenIds.has(bdProd.id)) continue;
      const customPrice = preciosWebMap[bdProd.id];
      if (customPrice && customPrice > 0 && bdProd.variants[0]) {
        bdProd.variants[0].price = customPrice;
      }
      products.push(bdProd);
      seenIds.add(bdProd.id);
    }

    if (allDocs.length > 0 || bulkDepotProducts.length > 0) {
      return { products, missingPrecioWeb, missingPhotos, source: "firestore" };
    }
  } catch (err) {
    console.error("Firestore live catalog fetch error:", err);
  }

  return {
    products: PERFUMES,
    missingPrecioWeb: [],
    missingPhotos: [],
    source: "local",
  };
}

export async function getCatalogProducts(): Promise<{
  products: Product[];
  source: "firestore" | "local";
}> {
  const { products, source } = await getCatalogAndMissingPhotos();
  return { products, source };
}

export async function getCatalogProductBySlug(
  slug: string
): Promise<Product | undefined> {
  const { products } = await getCatalogProducts();
  return products.find((p) => p.slug === slug || p.id === slug);
}
