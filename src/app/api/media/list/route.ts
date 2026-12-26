import { NextRequest, NextResponse } from "next/server";
import { isB2Configured, listMediaFromB2 } from "@/lib/b2";

export async function GET(req: NextRequest) {
  try {
    if (!isB2Configured()) {
      return NextResponse.json(
        { error: "Backblaze B2 no está configurado." },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(req.url);
    const prefix = searchParams.get("prefix") || undefined;
    const files = await listMediaFromB2(prefix);

    return NextResponse.json({ files });
  } catch (error) {
    console.error("List B2 error:", error);
    return NextResponse.json(
      { error: "No se pudo listar el bucket de Backblaze B2." },
      { status: 500 }
    );
  }
}
