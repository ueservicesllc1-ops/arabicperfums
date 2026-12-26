import { NextRequest, NextResponse } from "next/server";
import {
  getOrCreateUserProfile,
  getUserOrdersFromFirestore,
  getUserSessionFromCookie,
  updateUserAddressInFirestore,
  USER_SESSION_COOKIE,
} from "@/lib/firebaseAuth";

export async function GET() {
  const session = await getUserSessionFromCookie();
  if (!session) {
    return NextResponse.json({ authenticated: false, profile: null, orders: [] });
  }

  const [profile, orders] = await Promise.all([
    getOrCreateUserProfile(session),
    getUserOrdersFromFirestore(session),
  ]);

  return NextResponse.json({
    authenticated: true,
    profile,
    orders,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getUserSessionFromCookie();
  if (!session) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const ok = await updateUserAddressInFirestore(session, body.savedAddress);
    return NextResponse.json({ ok });
  } catch {
    return NextResponse.json(
      { error: "No se pudo guardar la dirección." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(USER_SESSION_COOKIE);
  return res;
}
