import { Suspense } from "react";
import { connection } from "next/server";
import { getCatalogProducts } from "@/lib/catalog";
import { HomeBestSellersClient, HomeHeroAndTrust } from "@/components/HomeClient";

async function hasWorkingImage(url: string): Promise<boolean> {
  if (url.startsWith("/")) return true;
  try {
    const res = await fetch(url, {
      method: "HEAD",
      signal: AbortSignal.timeout(2500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function LiveBestSellersAndBrands() {
  await connection();
  const { products } = await getCatalogProducts();
  const pool = products.filter((p) => p.isBestSeller);
  const candidates = (pool.length >= 12 ? pool : products).slice(0, 16);

  const checks = await Promise.all(
    candidates.map(async (p) => ({
      product: p,
      ok: await hasWorkingImage(p.image),
    }))
  );

  const displaySellers = checks
    .filter((c) => c.ok)
    .map((c) => c.product)
    .slice(0, 4);

  const liveBrands = Array.from(new Set(products.map((p) => p.brand)))
    .sort()
    .slice(0, 28);

  return (
    <HomeBestSellersClient
      displaySellers={displaySellers}
      totalCount={products.length}
      liveBrands={liveBrands}
    />
  );
}

export default function HomePage() {
  return (
    <div>
      <HomeHeroAndTrust />

      <Suspense
        fallback={
          <div className="max-w-7xl mx-auto px-4 py-14 text-sm text-zinc-500">
            Cargando fragancias destacadas...
          </div>
        }
      >
        <LiveBestSellersAndBrands />
      </Suspense>
    </div>
  );
}
