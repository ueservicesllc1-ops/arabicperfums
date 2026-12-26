import { NextRequest, NextResponse } from "next/server";
import {
  encodeSessionCookie,
  firebaseSignUp,
  getOrCreateUserProfile,
  USER_SESSION_COOKIE,
} from "@/lib/firebaseAuth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = (body.email as string)?.trim().toLowerCase();
    const password = body.password as string;
    const displayName = (body.displayName as string)?.trim() || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Ingresa tu correo y contraseña." },
        { status: 400 }
      );
    }

    const session = await firebaseSignUp(email, password, displayName);
    const profile = await getOrCreateUserProfile(session);

    const res = NextResponse.json({ ok: true, profile });
    res.cookies.set(USER_SESSION_COOKIE, encodeSessionCookie(session), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Error al registrar usuario.",
      },
      { status: 400 }
    );
  }
}
