import { NextRequest, NextResponse } from "next/server";
import { verifyEmailToken } from "@/lib/mailer";
import { getFirestoreDb } from "@/lib/firestore";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token") || "";
  const verified = verifyEmailToken(token);

  if (!verified) {
    return NextResponse.json(
      { ok: false, error: "Enlace de verificación inválido o expirado." },
      { status: 400 }
    );
  }

  const db = getFirestoreDb();
  if (db) {
    await db
      .collection("users")
      .doc(verified.uid)
      .set({ emailVerified: true }, { merge: true });
  }

  return NextResponse.json({
    ok: true,
    email: verified.email,
  });
}
