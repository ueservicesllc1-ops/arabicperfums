import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminRequestAuthenticated } from "@/lib/adminAuth";
import { getCatalogAndMissingPhotos, MissingPhotoProduct } from "@/lib/catalog";
import { getFirestoreDb } from "@/lib/firestore";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const verifyUrls = searchParams.get("verifyUrls") === "1";

    const { products, missingPhotos, source } = await getCatalogAndMissingPhotos({
      bypassCache: true,
    });
    const allMissing: MissingPhotoProduct[] = [...missingPhotos];
    let validCount = products.length;

    if (verifyUrls) {
      const broken: MissingPhotoProduct[] = [];
      const batchSize = 30;
      for (let i = 0; i < products.length; i += batchSize) {
        const chunk = products.slice(i, i + batchSize);
        await Promise.all(
          chunk.map(async (p) => {
            if (p.image.startsWith("/")) return;
            try {
              const res = await fetch(p.image, {
                method: "HEAD",
                signal: AbortSignal.timeout(4000),
              });
              if (!res.ok) {
                broken.push({
                  id: p.id,
                  brand: p.brand,
                  name: p.name,
                  sku: p.variants[0]?.sku || p.id,
                  costPrice: p.variants[0]?.price || 0,
                  reason: `URL rota (HTTP ${res.status})`,
                });
              }
            } catch {
              broken.push({
                id: p.id,
                brand: p.brand,
                name: p.name,
                sku: p.variants[0]?.sku || p.id,
                costPrice: p.variants[0]?.price || 0,
                reason: "URL inaccesible",
              });
            }
          })
        );
      }
      validCount = products.length - broken.length;
      allMissing.push(...broken);
    }

    return NextResponse.json({
      source,
      totalWithPhoto: validCount,
      missingPhotos: allMissing,
    });
  } catch (error) {
    console.error("Missing photos GET error:", error);
    return NextResponse.json(
      { error: "No se pudieron consultar los perfumes sin foto." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!(await isAdminRequestAuthenticated())) {
      return NextResponse.json(
        { error: "No autorizado. Ingresa el PIN de administrador." },
        { status: 401 }
      );
    }
    const body = await req.json();
    const productId = (body.productId as string)?.trim();
    const imageUrl = (body.imageUrl as string)?.trim();

    if (!productId || !imageUrl) {
      return NextResponse.json(
        { error: "Faltan productId o imageUrl." },
        { status: 400 }
      );
    }

    // 1. Si tenemos Firebase Admin configurado, actualizamos directo con privilegios
    const db = getFirestoreDb();
    if (db) {
      await db.collection("perfumes").doc(productId).update({ imageUrl });
      revalidatePath("/");
      revalidatePath("/catalogo");
      return NextResponse.json({ ok: true, mode: "admin" });
    }

    // 2. Si solo tenemos API Key pública, intentamos PATCH vía Firestore REST API
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const apiKey = process.env.FIREBASE_WEB_API_KEY;

    if (!projectId || !apiKey) {
      return NextResponse.json(
        { error: "Firestore no está configurado." },
        { status: 503 }
      );
    }

    const patchUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/perfumes/${encodeURIComponent(productId)}?updateMask.fieldPaths=imageUrl&key=${apiKey}`;

    const res = await fetch(patchUrl, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          imageUrl: { stringValue: imageUrl },
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        {
          error:
            "La foto se subió a Backblaze B2, pero Firestore bloqueó la escritura pública. Agrega FIREBASE_CLIENT_EMAIL y FIREBASE_PRIVATE_KEY en .env.local para guardar automáticamente.",
          detail: errText,
        },
        { status: 403 }
      );
    }

    revalidatePath("/");
    revalidatePath("/catalogo");
    return NextResponse.json({ ok: true, mode: "rest" });
  } catch (error) {
    console.error("Missing photos PATCH error:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la foto en Firestore." },
      { status: 500 }
    );
  }
}
