import { getObjectFromB2, isB2Configured, uploadMediaToB2 } from "@/lib/b2";
import { getFirestoreDb } from "@/lib/firestore";

const PRECIOS_WEB_KEY = "config/preciosweb.json";

export async function getPreciosWebMap(): Promise<Record<string, number>> {
  if (!isB2Configured()) return {};

  try {
    const res = await getObjectFromB2(PRECIOS_WEB_KEY);
    if (!res.Body) return {};
    const text = await res.Body.transformToString("utf-8");
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object") {
      return parsed as Record<string, number>;
    }
  } catch {
    // El archivo aún no existe en B2
  }
  return {};
}

export async function savePrecioWeb(
  productId: string,
  precioWeb: number | null
): Promise<Record<string, number>> {
  const current = await getPreciosWebMap();

  if (precioWeb !== null && Number.isFinite(precioWeb) && precioWeb > 0) {
    current[productId] = Math.round(precioWeb * 100) / 100;
  } else {
    delete current[productId];
  }

  if (isB2Configured()) {
    await uploadMediaToB2({
      key: PRECIOS_WEB_KEY,
      body: Buffer.from(JSON.stringify(current, null, 2), "utf-8"),
      contentType: "application/json",
    });
  }

  const db = getFirestoreDb();
  if (db) {
    await db
      .collection("perfumes")
      .doc(productId)
      .set(
        {
          preciosweb:
            precioWeb !== null && precioWeb > 0
              ? Math.round(precioWeb * 100) / 100
              : null,
        },
        { merge: true }
      );
  }

  return current;
}
