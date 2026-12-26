import { getObjectFromB2, isB2Configured, uploadMediaToB2 } from "@/lib/b2";
import { Product } from "@/types/store";

const BULKDEPOT_CATALOG_KEY = "config/bulkdepot-catalog.json";

export async function getBulkDepotCatalogFromB2(): Promise<Product[]> {
  if (!isB2Configured()) return [];

  try {
    const res = await getObjectFromB2(BULKDEPOT_CATALOG_KEY);
    if (!res.Body) return [];
    const text = await res.Body.transformToString("utf-8");
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return parsed as Product[];
    }
  } catch {
    // Aún no existe en B2
  }
  return [];
}

export async function mergeBulkDepotCatalogToB2(
  newProducts: Product[]
): Promise<number> {
  const existing = await getBulkDepotCatalogFromB2();
  const map = new Map<string, Product>();

  for (const p of existing) {
    map.set(p.id, p);
  }
  for (const p of newProducts) {
    map.set(p.id, p);
  }

  const merged = Array.from(map.values());

  if (isB2Configured()) {
    await uploadMediaToB2({
      key: BULKDEPOT_CATALOG_KEY,
      body: Buffer.from(JSON.stringify(merged), "utf-8"),
      contentType: "application/json",
    });
  }

  return merged.length;
}
