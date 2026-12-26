import { cert, getApps, initializeApp } from "firebase-admin/app";
import { Firestore, getFirestore } from "firebase-admin/firestore";
import { PERFUMES } from "@/data/perfumes";
import { Product } from "@/types/store";

export function isFirestoreConfigured(): boolean {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  return Boolean(
    projectId &&
      clientEmail &&
      privateKey &&
      !projectId.includes("reemplaza") &&
      !clientEmail.includes("reemplaza") &&
      !privateKey.includes("reemplaza")
  );
}

export function getFirestoreDb(): Firestore | null {
  if (!isFirestoreConfigured()) {
    return null;
  }

  if (getApps().length === 0) {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID!,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL!,
        privateKey: process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
      }),
    });
  }

  return getFirestore();
}

export async function getProductsFromFirestore(): Promise<{
  products: Product[];
  source: "firestore" | "local";
}> {
  const db = getFirestoreDb();
  if (!db) {
    return { products: PERFUMES, source: "local" };
  }

  const snapshot = await db.collection("perfumes").get();
  if (snapshot.empty) {
    return { products: PERFUMES, source: "local" };
  }

  const products = snapshot.docs.map((doc) => doc.data() as Product);
  return { products, source: "firestore" };
}

export async function seedProductsToFirestore(): Promise<number> {
  const db = getFirestoreDb();
  if (!db) {
    throw new Error("Firestore no está configurado.");
  }

  const batch = db.batch();
  for (const perfume of PERFUMES) {
    const ref = db.collection("perfumes").doc(perfume.id);
    batch.set(ref, perfume, { merge: true });
  }
  await batch.commit();
  return PERFUMES.length;
}

export interface OrderRecord {
  sessionId: string;
  customerEmail: string;
  customerName: string;
  amountTotal: number;
  currency: string;
  paymentStatus: string;
  shippoRateId?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  labelUrl?: string;
  shippingCity?: string;
  createdAt: string;
}

export async function saveOrderToFirestore(order: OrderRecord) {
  const db = getFirestoreDb();
  if (!db) return { saved: false, reason: "firestore_not_configured" };

  await db.collection("orders").doc(order.sessionId).set(order, { merge: true });
  return { saved: true };
}

export async function listOrdersFromFirestore(): Promise<{
  orders: OrderRecord[];
  source: "firestore" | "unconfigured";
}> {
  const db = getFirestoreDb();
  if (!db) {
    return { orders: [], source: "unconfigured" };
  }

  const snapshot = await db
    .collection("orders")
    .orderBy("createdAt", "desc")
    .limit(50)
    .get();

  return {
    orders: snapshot.docs.map((d) => d.data() as OrderRecord),
    source: "firestore",
  };
}

export interface MediaRecord {
  key: string;
  mediaType: "image" | "video" | "audio";
  contentType: string;
  size: number;
  proxyUrl: string;
  productId?: string;
  createdAt: string;
}

export async function saveMediaRecordToFirestore(media: MediaRecord) {
  const db = getFirestoreDb();
  if (!db) return { saved: false };

  const docId = media.key.replace(/\//g, "__");
  await db.collection("media").doc(docId).set(media, { merge: true });
  return { saved: true };
}
