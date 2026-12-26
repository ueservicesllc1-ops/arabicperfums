import { Suspense } from "react";
import { connection } from "next/server";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { getCatalogProducts } from "@/lib/catalog";

export const metadata = {
  title: "Catálogo de Perfumes | Arabic Perfums",
  description:
    "Explora nuestro catálogo completo de perfumes árabes, alta perfumería nicho y diseñador con filtros por marca, categoría, género y precio.",
};

async function LiveCatalogLoader() {
  await connection();
  const { products } = await getCatalogProducts();
  return <CatalogBrowser products={products} />;
}

export default function CatalogoPage() {
  return (
    <div className="bg-white min-h-screen">
      <div className="bg-[#F7F5F0] border-b border-[#E6E3DC] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8C6D46]">
            Catálogo Oficial
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 mt-1">
            Todas las Fragancias
          </h1>
          <p className="text-sm text-zinc-600 mt-1 max-w-2xl">
            Filtra por casa perfumista, concentración, género o rango de precio.
            Todos los frascos se envían sellados de origen con número de rastreo.
          </p>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="max-w-7xl mx-auto px-4 py-12 text-sm text-zinc-500">
            Cargando catálogo en vivo...
          </div>
        }
      >
        <LiveCatalogLoader />
      </Suspense>
    </div>
  );
}
