import { NextResponse } from "next/server";
import { listOrdersFromFirestore } from "@/lib/firestore";

export async function GET() {
  try {
    const result = await listOrdersFromFirestore();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Firestore orders GET error:", error);
    return NextResponse.json(
      { error: "Error al leer órdenes desde Firestore." },
      { status: 500 }
    );
  }
}
