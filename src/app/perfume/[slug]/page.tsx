import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";
import { connection } from "next/server";
import { PERFUMES } from "@/data/perfumes";
import { getCatalogProductBySlug, getCatalogProducts } from "@/lib/catalog";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { ProductCard } from "@/components/ProductCard";

interface PerfumePageProps {
  params: Promise<{ slug: string }>;
}

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://arabicperfums-production.up.railway.app";

export async function generateMetadata({
  params,
}: PerfumePageProps): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const product = await getCatalogProductBySlug(slug);
  if (!product) {
    return { title: "Fragancia no encontrada | Arabic Perfums" };
  }

  const variant = product.variants[0];
  const priceStr = variant ? variant.price.toFixed(2) : "0.00";
  const availability =
    variant && variant.stock > 0 ? "in stock" : "out of stock";
  const imageUrl = product.image.startsWith("/")
    ? `${SITE_URL}${product.image}`
    : product.image;
  const canonicalUrl = `${SITE_URL}/perfume/${product.slug}`;

  return {
    title: `${product.name} | Arabic Perfums`,
    description: (product.description || product.subtitle || product.name).slice(
      0,
      300
    ),
    openGraph: {
      title: product.name,
      description: (
        product.description ||
        product.subtitle ||
        product.name
      ).slice(0, 300),
      url: canonicalUrl,
      images: imageUrl ? [{ url: imageUrl }] : undefined,
    },
    other: {
      "og:price:amount": priceStr,
      "og:price:currency": "USD",
      "product:price:amount": priceStr,
      "product:price:currency": "USD",
      "product:brand": product.brand,
      "product:availability": availability,
      "product:condition": "new",
      "product:retailer_item_id": product.id,
    },
  };
}

export function generateStaticParams() {
  return PERFUMES.map((p) => ({ slug: p.slug }));
}

async function PerfumeContent({ slug }: { slug: string }) {
  await connection();
  const product = await getCatalogProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const { products } = await getCatalogProducts();
  const related = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 3);

  const variant = product.variants[0];
  const imageUrl = product.image.startsWith("/")
    ? `${SITE_URL}${product.image}`
    : product.image;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    productID: product.id,
    sku: variant?.sku || product.id,
    name: product.name,
    description: product.description || product.subtitle || product.name,
    image: imageUrl,
    brand: {
      "@type": "Brand",
      name: product.brand,
    },
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/perfume/${product.slug}`,
      priceCurrency: "USD",
      price: variant ? variant.price.toFixed(2) : "0.00",
      availability:
        variant && variant.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient product={product} />

      {related.length > 0 && (
        <section className="mt-20 pt-12 border-t border-[#E6E3DC]">
          <h2 className="font-serif text-2xl font-semibold text-zinc-900 mb-6">
            También en {product.category}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default async function PerfumeDetailPage({ params }: PerfumePageProps) {
  const { slug } = await params;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        href="/catalogo"
        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 hover:text-zinc-900 mb-8"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Volver al catálogo
      </Link>

      <Suspense
        fallback={
          <div className="py-16 text-center text-sm text-zinc-500">
            Cargando ficha de fragancia...
          </div>
        }
      >
        <PerfumeContent slug={slug} />
      </Suspense>
    </div>
  );
}
