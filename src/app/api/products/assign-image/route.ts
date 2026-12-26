import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminRequestAuthenticated } from "@/lib/adminAuth";
import { isB2Configured, uploadMediaToB2 } from "@/lib/b2";
import { getFirestoreDb, saveMediaRecordToFirestore } from "@/lib/firestore";

export async function POST(req: NextRequest) {
  try {
    if (!(await isAdminRequestAuthenticated())) {
      return NextResponse.json(
        { error: "No autorizado. Ingresa el PIN de administrador." },
        { status: 401 }
      );
    }

    if (!isB2Configured()) {
      return NextResponse.json(
        { error: "Backblaze B2 no está configurado." },
        { status: 503 }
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

    // 1. Descargar la imagen elegida desde internet en el servidor
    const imgRes = await fetch(imageUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!imgRes.ok) {
      return NextResponse.json(
        {
          error:
            "No se pudo descargar esa imagen (el servidor origen la bloqueó). Prueba eligiendo otra de la galería.",
        },
        { status: 400 }
      );
    }

    const contentType = imgRes.headers.get("content-type") || "image/jpeg";
    if (!contentType.startsWith("image/")) {
      return NextResponse.json(
        { error: "El enlace seleccionado no es una imagen válida." },
        { status: 400 }
      );
    }

    const ext = contentType.includes("png")
      ? "png"
      : contentType.includes("webp")
      ? "webp"
      : "jpg";
    const buffer = Buffer.from(await imgRes.arrayBuffer());
    const key = `images/perfumes/${productId}.${ext}`;

    // 2. Subir a Backblaze B2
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
      productId,
      createdAt: new Date().toISOString(),
    });

    // 3. Actualizar imageUrl en Firestore
    const db = getFirestoreDb();
    if (db) {
      await db
        .collection("perfumes")
        .doc(productId)
        .update({ imageUrl: uploaded.proxyUrl });
      revalidatePath("/");
      revalidatePath("/catalogo");
      return NextResponse.json({
        ok: true,
        proxyUrl: uploaded.proxyUrl,
        firestoreUpdated: true,
      });
    }

    const projectId = process.env.FIREBASE_PROJECT_ID;
    const apiKey = process.env.FIREBASE_WEB_API_KEY;
    if (projectId && apiKey) {
      const patchUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/perfumes/${encodeURIComponent(
        productId
      )}?updateMask.fieldPaths=imageUrl&key=${apiKey}`;

      const patchRes = await fetch(patchUrl, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fields: {
            imageUrl: { stringValue: uploaded.proxyUrl },
          },
        }),
      });

      revalidatePath("/");
      revalidatePath("/catalogo");
      return NextResponse.json({
        ok: true,
        proxyUrl: uploaded.proxyUrl,
        firestoreUpdated: patchRes.ok,
        storedIn: "b2",
      });
    }

    revalidatePath("/");
    revalidatePath("/catalogo");
    return NextResponse.json({
      ok: true,
      proxyUrl: uploaded.proxyUrl,
      firestoreUpdated: true,
    });
  } catch (error) {
    console.error("Assign image error:", error);
    return NextResponse.json(
      { error: "Error al guardar la imagen en Backblaze B2." },
      { status: 500 }
    );
  }
}
