import { NextRequest, NextResponse } from "next/server";
import {
  encodeSessionCookie,
  getOrCreateUserProfile,
  USER_SESSION_COOKIE,
  UserSession,
} from "@/lib/firebaseAuth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const idToken = (body.idToken as string)?.trim();
    const apiKey = process.env.FIREBASE_WEB_API_KEY;

    if (!idToken || !apiKey) {
      return NextResponse.json(
        { error: "Token de Google inválido." },
        { status: 400 }
      );
    }

    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      }
    );

    const lookupData = await lookupRes.json();
    const user = lookupData?.users?.[0];

    if (!lookupRes.ok || !user?.localId) {
      return NextResponse.json(
        { error: "No se pudo verificar la cuenta de Google." },
        { status: 401 }
      );
    }

    const session: UserSession = {
      uid: user.localId,
      email: user.email || "",
      displayName:
        user.displayName || (user.email ? user.email.split("@")[0] : "Cliente"),
      idToken,
    };

    const profile = await getOrCreateUserProfile(session);

    const res = NextResponse.json({ ok: true, profile });
    res.cookies.set(USER_SESSION_COOKIE, encodeSessionCookie(session), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Error al iniciar sesión con Google." },
      { status: 500 }
    );
  }
}
