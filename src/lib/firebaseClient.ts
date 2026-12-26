import { getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup } from "firebase/auth";

function getFirebaseClientApp() {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  return initializeApp({
    apiKey:
      process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
      "AIzaSyCn5b43XaNvTg56ErYYazHaCLc8Ntbx2tw",
    authDomain:
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
      "envios-aaf94.firebaseapp.com",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "envios-aaf94",
  });
}

export async function signInWithGooglePopup(): Promise<string> {
  const app = getFirebaseClientApp();
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  const result = await signInWithPopup(auth, provider);
  return result.user.getIdToken();
}
