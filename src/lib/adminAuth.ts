import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "arabicperfums_admin";

export function getExpectedAdminPin(): string {
  return process.env.ADMIN_PIN || "1619";
}

export function getAdminSessionToken(): string {
  const pin = getExpectedAdminPin();
  return crypto
    .createHash("sha256")
    .update(`arabicperfums-admin-session:${pin}`)
    .digest("hex");
}

export async function isAdminRequestAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return false;
  return token === getAdminSessionToken();
}
