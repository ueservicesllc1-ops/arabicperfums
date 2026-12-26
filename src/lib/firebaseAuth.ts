import { cookies } from "next/headers";

export const USER_SESSION_COOKIE = "ap_user_session";

export interface UserSession {
  uid: string;
  email: string;
  displayName: string;
  idToken: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  points: number;
  totalSpent: number;
  ordersCount: number;
  savedAddress?: {
    phone?: string;
    street1?: string;
    street2?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };
  createdAt: string;
}

function getFirebaseWebKey(): string {
  const key = process.env.FIREBASE_WEB_API_KEY;
  if (!key) throw new Error("FIREBASE_WEB_API_KEY no configurada.");
  return key;
}

function getFirebaseProjectId(): string {
  return process.env.FIREBASE_PROJECT_ID || "envios-aaf94";
}

export async function firebaseSignUp(
  email: string,
  password: string,
  displayName: string
): Promise<UserSession> {
  const apiKey = getFirebaseWebKey();
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
    }
  );

  const data = await res.json();
  if (!res.ok) {
    const code = data?.error?.message || "SIGNUP_ERROR";
    if (code.includes("EMAIL_EXISTS")) {
      throw new Error("Este correo ya está registrado. Inicia sesión.");
    }
    if (code.includes("WEAK_PASSWORD")) {
      throw new Error("La contraseña debe tener al menos 6 caracteres.");
    }
    throw new Error("No se pudo crear la cuenta.");
  }

  // Actualizar displayName
  if (displayName) {
    await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:update?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken: data.idToken,
          displayName,
          returnSecureToken: false,
        }),
      }
    );
  }

  return {
    uid: data.localId,
    email: data.email,
    displayName: displayName || data.email.split("@")[0],
    idToken: data.idToken,
  };
}

export async function firebaseSignIn(
  email: string,
  password: string
): Promise<UserSession> {
  const apiKey = getFirebaseWebKey();
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
    }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error("Correo o contraseña incorrectos.");
  }

  return {
    uid: data.localId,
    email: data.email,
    displayName: data.displayName || data.email.split("@")[0],
    idToken: data.idToken,
  };
}

export async function getUserSessionFromCookie(): Promise<UserSession | null> {
  const store = await cookies();
  const raw = store.get(USER_SESSION_COOKIE)?.value;
  if (!raw) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(raw, "base64url").toString("utf8")
    ) as UserSession;
    if (!parsed.uid || !parsed.idToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function encodeSessionCookie(session: UserSession): string {
  return Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
}

export async function getOrCreateUserProfile(
  session: UserSession
): Promise<UserProfile> {
  const projectId = getFirebaseProjectId();
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${session.uid}`;

  try {
    const getRes = await fetch(url, {
      headers: { Authorization: `Bearer ${session.idToken}` },
      cache: "no-store",
    });

    if (getRes.ok) {
      const doc = await getRes.json();
      const f = doc.fields || {};
      const addrFields = f.savedAddress?.mapValue?.fields || {};
      return {
        uid: session.uid,
        email: f.email?.stringValue || session.email,
        displayName: f.displayName?.stringValue || session.displayName,
        points: Number(f.points?.integerValue || f.points?.doubleValue || 0),
        totalSpent: Number(
          f.totalSpent?.doubleValue || f.totalSpent?.integerValue || 0
        ),
        ordersCount: Number(f.ordersCount?.integerValue || 0),
        savedAddress: Object.keys(addrFields).length
          ? {
              phone: addrFields.phone?.stringValue || "",
              street1: addrFields.street1?.stringValue || "",
              street2: addrFields.street2?.stringValue || "",
              city: addrFields.city?.stringValue || "",
              state: addrFields.state?.stringValue || "",
              zip: addrFields.zip?.stringValue || "",
              country: addrFields.country?.stringValue || "US",
            }
          : undefined,
        createdAt: f.createdAt?.stringValue || new Date().toISOString(),
      };
    }

    // Crear perfil inicial con 50 puntos de bienvenida
    const initial: UserProfile = {
      uid: session.uid,
      email: session.email,
      displayName: session.displayName,
      points: 50,
      totalSpent: 0,
      ordersCount: 0,
      createdAt: new Date().toISOString(),
    };

    await fetch(url, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${session.idToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        fields: {
          uid: { stringValue: initial.uid },
          email: { stringValue: initial.email },
          displayName: { stringValue: initial.displayName },
          points: { integerValue: String(initial.points) },
          totalSpent: { doubleValue: 0 },
          ordersCount: { integerValue: "0" },
          createdAt: { stringValue: initial.createdAt },
        },
      }),
    });

    return initial;
  } catch {
    return {
      uid: session.uid,
      email: session.email,
      displayName: session.displayName,
      points: 50,
      totalSpent: 0,
      ordersCount: 0,
      createdAt: new Date().toISOString(),
    };
  }
}

export async function updateUserAddressInFirestore(
  session: UserSession,
  address: UserProfile["savedAddress"]
): Promise<boolean> {
  const projectId = getFirebaseProjectId();
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${session.uid}?updateMask.fieldPaths=savedAddress`;

  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${session.idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fields: {
        savedAddress: {
          mapValue: {
            fields: {
              phone: { stringValue: address?.phone || "" },
              street1: { stringValue: address?.street1 || "" },
              street2: { stringValue: address?.street2 || "" },
              city: { stringValue: address?.city || "" },
              state: { stringValue: address?.state || "" },
              zip: { stringValue: address?.zip || "" },
              country: { stringValue: address?.country || "US" },
            },
          },
        },
      },
    }),
  });

  return res.ok;
}

export async function getUserOrdersFromFirestore(session: UserSession) {
  const projectId = getFirebaseProjectId();
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.idToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "orders" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "customerEmail" },
              op: "EQUAL",
              value: { stringValue: session.email },
            },
          },
          limit: 25,
        },
      }),
      cache: "no-store",
    });

    if (!res.ok) return [];

    const rows = await res.json();
    if (!Array.isArray(rows)) return [];

    return rows
      .filter((r) => r.document?.fields)
      .map((r) => {
        const f = r.document.fields;
        return {
          sessionId: f.sessionId?.stringValue || r.document.name.split("/").pop(),
          amountTotal: Number(
            f.amountTotal?.doubleValue || f.amountTotal?.integerValue || 0
          ),
          currency: f.currency?.stringValue || "USD",
          paymentStatus: f.paymentStatus?.stringValue || "paid",
          trackingNumber: f.trackingNumber?.stringValue || "",
          shippingCity: f.shippingCity?.stringValue || "",
          pointsEarned: Number(f.pointsEarned?.integerValue || 0),
          createdAt: f.createdAt?.stringValue || "",
        };
      })
      .sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
  } catch {
    return [];
  }
}
