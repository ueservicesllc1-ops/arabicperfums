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

  return (
    <>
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
