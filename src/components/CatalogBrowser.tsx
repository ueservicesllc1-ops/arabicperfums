"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES, PERFUMES } from "@/data/perfumes";
import { Product } from "@/types/store";
import { ProductCard } from "@/components/ProductCard";
import { useLanguage } from "@/context/LanguageContext";

export function CatalogBrowser({
  products = PERFUMES,
}: {
  products?: Product[];
}) {
  const { t } = useLanguage();
  const urlParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(urlParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState(
    urlParams.get("category") || ""
  );

  useEffect(() => {
    setSearchQuery(urlParams.get("q") || "");
    setSelectedCategory(urlParams.get("category") || "");
  }, [urlParams]);
  const [selectedGender, setSelectedGender] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [priceRange, setPriceRange] = useState<"all" | "under60" | "60to150" | "over150">("all");
  const [sortBy, setSortBy] = useState<"bestsellers" | "price-asc" | "price-desc" | "rating">("bestsellers");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(24);

  const availableBrands = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand))).sort(),
    [products]
  );

  useEffect(() => {
    setVisibleCount(24);
  }, [searchQuery, selectedCategory, selectedGender, selectedBrand, priceRange, sortBy]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = products.filter((p) => {
      const basePrice = Math.min(...p.variants.map((v) => v.price));

      if (q) {
        const haystack = [
          p.brand,
          p.name,
          p.subtitle,
          p.category,
          ...p.variants.map((v) => `${v.sku} ${v.barcode || ""}`),
          ...p.notes.top,
          ...p.notes.heart,
          ...p.notes.base,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (selectedCategory && p.category !== selectedCategory) return false;
      if (selectedGender && p.gender !== selectedGender) return false;
      if (selectedBrand && p.brand !== selectedBrand) return false;

      if (priceRange === "under60" && basePrice >= 60) return false;
      if (priceRange === "60to150" && (basePrice < 60 || basePrice > 150)) return false;
      if (priceRange === "over150" && basePrice <= 150) return false;

      return true;
    });

    return [...list].sort((a, b) => {
      const priceA = Math.min(...a.variants.map((v) => v.price));
      const priceB = Math.min(...b.variants.map((v) => v.price));

      if (sortBy === "price-asc") return priceA - priceB;
      if (sortBy === "price-desc") return priceB - priceA;
      if (sortBy === "rating") return b.rating - a.rating;
      return (b.isBestSeller ? 1 : 0) - (a.isBestSeller ? 1 : 0) || b.reviewCount - a.reviewCount;
    });
  }, [products, searchQuery, selectedCategory, selectedGender, selectedBrand, priceRange, sortBy]);

  const hasActiveFilters = Boolean(
    searchQuery || selectedCategory || selectedGender || selectedBrand || priceRange !== "all"
  );

  const clearAll = () => {
    setSearchQuery("");
    setSelectedCategory("");
    setSelectedGender("");
    setSelectedBrand("");
    setPriceRange("all");
  };

  return (
    <section id="catalogo" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E6E3DC]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C6D46]">
            {t("Catálogo Curado", "Curated Catalog")}
          </p>
          <h2 className="font-serif text-3xl font-semibold text-zinc-900 mt-1">
            {t("Fragancias Originales", "Authentic Fragrances")}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border border-[#E6E3DC] bg-[#FAF9F6] rounded-sm cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {t("Filtros", "Filters")}
          </button>

          <span className="text-xs text-zinc-500">
            {t("Mostrando", "Showing")}{" "}
            <strong className="text-zinc-900">
              {Math.min(visibleCount, filtered.length)}
            </strong>{" "}
            {t("de", "of")} {filtered.length} {t("referencias", "items")}
          </span>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label={t("Ordenar por", "Sort by")}
            className="h-9 px-3 text-xs font-medium bg-white border border-[#E6E3DC] rounded-sm text-zinc-800 focus:outline-none focus:border-[#6B2D38]"
          >
            <option value="bestsellers">
              {t("Ordenar: Más vendidos", "Sort: Best Sellers")}
            </option>
            <option value="price-asc">
              {t("Precio: Menor a mayor", "Price: Low to High")}
            </option>
            <option value="price-desc">
              {t("Precio: Mayor a menor", "Price: High to Low")}
            </option>
            <option value="rating">
              {t("Mejor valorados", "Top Rated")}
            </option>
          </select>
        </div>
      </div>

      {/* Active filter pills */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 pt-4">
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm text-zinc-800 cursor-pointer"
            >
              Búsqueda: &ldquo;{searchQuery}&rdquo; <X className="w-3 h-3" />
            </button>
          )}
          {selectedCategory && (
            <button
              type="button"
              onClick={() => setSelectedCategory("")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm text-zinc-800 cursor-pointer"
            >
              {selectedCategory} <X className="w-3 h-3" />
            </button>
          )}
          {selectedGender && (
            <button
              type="button"
              onClick={() => setSelectedGender("")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm text-zinc-800 cursor-pointer"
            >
              {selectedGender} <X className="w-3 h-3" />
            </button>
          )}
          {selectedBrand && (
            <button
              type="button"
              onClick={() => setSelectedBrand("")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm text-zinc-800 cursor-pointer"
            >
              {selectedBrand} <X className="w-3 h-3" />
            </button>
          )}
          {priceRange !== "all" && (
            <button
              type="button"
              onClick={() => setPriceRange("all")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm text-zinc-800 cursor-pointer"
            >
              Precio filtrado <X className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-medium text-[#6B2D38] hover:underline ml-1 cursor-pointer"
          >
            Limpiar todo
          </button>
        </div>
      )}

      {/* Main layout: Sidebar + Grid */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Filters */}
        <aside
          className={`lg:col-span-3 space-y-6 ${
            mobileFiltersOpen ? "block" : "hidden lg:block"
          }`}
        >
          {/* Search inside sidebar for mobile */}
          <div className="lg:hidden">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-2">
              Buscar
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Perfume, marca o nota..."
              className="w-full h-9 px-3 text-xs bg-[#FAF9F6] border border-[#E6E3DC] rounded-sm"
            />
          </div>

          {/* Categories */}
          <div className="border-b border-[#E6E3DC] pb-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-3">
              Categoría
            </h3>
            <ul className="space-y-1.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => setSelectedCategory("")}
                  className={`w-full text-left py-1 cursor-pointer ${
                    selectedCategory === ""
                      ? "font-semibold text-[#6B2D38]"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  Todas las categorías
                </button>
              </li>
              {CATEGORIES.map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`w-full text-left py-1 cursor-pointer ${
                      selectedCategory === cat
                        ? "font-semibold text-[#6B2D38]"
                        : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    {cat}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Gender */}
          <div className="border-b border-[#E6E3DC] pb-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-3">
              Género
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {["", "Unisex", "Hombre", "Mujer"].map((g) => (
                <button
                  key={g || "all"}
                  type="button"
                  onClick={() => setSelectedGender(g)}
                  className={`px-3 py-1.5 text-xs rounded-sm border cursor-pointer ${
                    selectedGender === g
                      ? "bg-[#18181B] text-white border-[#18181B]"
                      : "bg-[#FAF9F6] text-zinc-700 border-[#E6E3DC] hover:border-zinc-400"
                  }`}
                >
                  {g || "Todos"}
                </button>
              ))}
            </div>
          </div>

          {/* Price */}
          <div className="border-b border-[#E6E3DC] pb-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-3">
              Rango de Precio
            </h3>
            <ul className="space-y-1.5 text-sm">
              {[
                { id: "all", label: "Todos los precios" },
                { id: "under60", label: "Hasta $60 USD" },
                { id: "60to150", label: "$60 – $150 USD" },
                { id: "over150", label: "Más de $150 USD" },
              ].map((opt) => (
                <li key={opt.id}>
                  <button
                    type="button"
                    onClick={() => setPriceRange(opt.id as typeof priceRange)}
                    className={`w-full text-left py-1 cursor-pointer ${
                      priceRange === opt.id
                        ? "font-semibold text-[#6B2D38]"
                        : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Brands */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-3">
              Casas &amp; Marcas
            </h3>
            <ul className="space-y-1.5 text-xs max-h-56 overflow-y-auto pr-1">
              <li>
                <button
                  type="button"
                  onClick={() => setSelectedBrand("")}
                  className={`w-full text-left py-1 cursor-pointer ${
                    selectedBrand === ""
                      ? "font-semibold text-[#6B2D38]"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  Todas las marcas
                </button>
              </li>
              {availableBrands.map((brand) => (
                <li key={brand}>
                  <button
                    type="button"
                    onClick={() => setSelectedBrand(brand)}
                    className={`w-full text-left py-1 cursor-pointer ${
                      selectedBrand === brand
                        ? "font-semibold text-[#6B2D38]"
                        : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    {brand}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {filtered.length === 0 ? (
            <div className="border border-[#E6E3DC] bg-[#FAF9F6] rounded-sm p-12 text-center">
              <p className="font-serif text-xl text-zinc-900 mb-2">
                No encontramos fragancias con esos filtros
              </p>
              <p className="text-sm text-zinc-500 mb-6">
                Prueba limpiando los filtros o buscando otra casa perfumista.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="px-5 py-2.5 bg-[#18181B] text-white text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer"
              >
                Ver todo el catálogo
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {filtered.slice(0, visibleCount).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {visibleCount < filtered.length && (
                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 24)}
                    className="px-7 py-3 bg-[#18181B] hover:bg-zinc-800 text-white text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer transition-colors"
                  >
                    {t("Cargar más fragancias", "Load more fragrances")} (
                    {filtered.length - visibleCount}{" "}
                    {t("restantes", "remaining")})
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
