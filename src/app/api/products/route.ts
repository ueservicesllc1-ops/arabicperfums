import { NextRequest, NextResponse } from "next/server";
import { getCatalogProducts } from "@/lib/catalog";
import {
  getFirestoreDb,
  seedProductsToFirestore,
} from "@/lib/firestore";
import { Product } from "@/types/store";

export async function GET() {
  try {
    const result = await getCatalogProducts();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Firestore products GET error:", error);
    return NextResponse.json(
      { error: "Error al leer productos desde Firestore." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (body.action === "seed") {
      const count = await seedProductsToFirestore();
      return NextResponse.json({ ok: true, seeded: count });
    }

    const db = getFirestoreDb();
    if (!db) {
      return NextResponse.json(
        { error: "Firestore no está configurado." },
        { status: 503 }
      );
    }

    const product = body.product as Product;
    if (!product?.id || !product?.slug || !product?.name) {
      return NextResponse.json(
        { error: "Faltan campos obligatorios del producto (id, slug, name)." },
        { status: 400 }
      );
    }

    await db.collection("perfumes").doc(product.id).set(product, { merge: true });
    return NextResponse.json({ ok: true, id: product.id });
  } catch (error) {
    console.error("Firestore products POST error:", error);
    return NextResponse.json(
      { error: "Error al guardar en Firestore." },
      { status: 500 }
    );
  }
}
