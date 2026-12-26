import { NextRequest, NextResponse } from "next/server";
import { isAdminRequestAuthenticated } from "@/lib/adminAuth";
import { isB2Configured, uploadMediaToB2 } from "@/lib/b2";
import { saveMediaRecordToFirestore } from "@/lib/firestore";

const ALLOWED_PREFIXES = ["image/", "video/", "audio/"];

function detectFolder(mimeType: string): "images" | "videos" | "audio" {
  if (mimeType.startsWith("video/")) return "videos";
  if (mimeType.startsWith("audio/")) return "audio";
  return "images";
}

function detectMediaType(mimeType: string): "image" | "video" | "audio" {
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  return "image";
}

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

    const formData = await req.formData();
    const file = formData.get("file");
    const productId = (formData.get("productId") as string | null) || undefined;

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Debes adjuntar un archivo en el campo 'file'." },
        { status: 400 }
      );
    }

    const contentType = file.type || "application/octet-stream";
    if (!ALLOWED_PREFIXES.some((p) => contentType.startsWith(p))) {
      return NextResponse.json(
        {
          error:
            "Tipo de archivo no permitido. Solo imágenes, videos o audios.",
        },
        { status: 400 }
      );
    }

    const folder = detectFolder(contentType);
    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9.\-_]/g, "-");
    const key = `${folder}/${Date.now()}-${safeName}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await uploadMediaToB2({
      key,
      body: buffer,
      contentType,
    });

    await saveMediaRecordToFirestore({
      key: uploaded.key,
      mediaType: detectMediaType(contentType),
      contentType,
      size: buffer.length,
      proxyUrl: uploaded.proxyUrl,
      productId,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({
      ok: true,
      ...uploaded,
      contentType,
      size: buffer.length,
    });
  } catch (error) {
    console.error("Upload B2 error:", error);
    return NextResponse.json(
      { error: "No se pudo subir el archivo a Backblaze B2." },
      { status: 500 }
    );
  }
}
