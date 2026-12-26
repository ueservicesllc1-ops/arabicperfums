"use client";

import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CreditCard,
  Truck,
  BadgePercent,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { Product } from "@/types/store";
import { ProductCard } from "@/components/ProductCard";

const FEATURED_COLLECTIONS = [
  {
    es: "Árabes & Oud",
    en: "Arabic & Oud",
    subtitle: "Lattafa, Al Haramain, Armaf",
    image: "/images/perfume-oud-amber.jpg",
    href: "/catalogo?category=%C3%81rabes%20%26%20Oud",
  },
  {
    es: "Alta Perfumería",
    en: "Niche Perfumery",
    subtitle: "Initio, Tom Ford, Xerjoff",
    image: "/images/perfume-noir-smoke.jpg",
    href: "/catalogo?category=Nicho",
  },
  {
    es: "Florales & Ámbar",
    en: "Floral & Amber",
    subtitle: "Parfums de Marly, Lattafa",
    image: "/images/perfume-rose-ivory.jpg",
    href: "/catalogo?category=Florales%20%26%20%C3%81mbar",
  },
  {
    es: "Sets de Regalo",
    en: "Gift Sets",
    subtitle: "Coffrets & 10 ml atomizers",
    image: "/images/perfume-emerald-attar.jpg",
    href: "/catalogo?category=Sets%20de%20Regalo",
  },
];

export function HomeHeroAndTrust() {
  const { t } = useLanguage();

  return (
    <>
      <section className="relative w-full overflow-hidden bg-[#1D050A] text-white border-b border-zinc-900">
        <img
          src="/images/hero-banner.jpg"
          alt="Arabic Perfums — Timeless Scents, Arab Inspired"
          className="w-full h-auto md:h-[580px] lg:h-[640px] object-cover object-[center_82%] block"
        />
        <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#140407]/85 via-[#140407]/40 to-transparent pointer-events-none" />

        <div className="md:absolute md:inset-0 md:flex md:items-center">
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-0">
            <div className="max-w-md lg:max-w-lg lg:-translate-x-8 space-y-3 lg:space-y-4">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-black/35 backdrop-blur-xs border border-white/15 rounded-sm text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E5C98B]">
                <Sparkles className="w-3 h-3" />
                {t(
                  "Curaduría Árabe & Alta Perfumería",
                  "Arabic & Niche Fragrance Curation"
                )}
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl lg:text-[40px] font-semibold text-[#FAF9F6] leading-[1.08] tracking-tight drop-shadow-sm">
                {t(
                  "Fragancias auténticas a precio directo de almacén.",
                  "Authentic fragrances at direct warehouse prices."
                )}
              </h1>

              <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                {t(
                  "Extractos orientales de Lattafa, Al Haramain y Armaf junto a casas nicho como Initio, Xerjoff y Tom Ford. Frascos sellados de origen, envíos asegurados y pago seguro encriptado.",
                  "Oriental extracts by Lattafa, Al Haramain, and Armaf alongside niche houses like Initio, Xerjoff, and Tom Ford. Factory-sealed bottles, insured shipping, and encrypted checkout."
                )}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/catalogo"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#6B2D38] hover:bg-[#823744] text-white text-xs sm:text-sm font-semibold rounded-sm transition-colors shadow-md"
                >
                  {t("Explorar Catálogo", "Explore Catalog")}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/catalogo?category=%C3%81rabes%20%26%20Oud"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-black/40 hover:bg-black/60 border border-white/25 text-[#FAF9F6] text-xs sm:text-sm font-semibold rounded-sm transition-colors backdrop-blur-xs"
                >
                  {t("Ver Árabes & Oud", "Shop Arabic & Oud")}
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-5 pt-3 border-t border-white/15 max-w-xs">
                <div>
                  <p className="font-serif text-lg lg:text-xl font-semibold text-[#E5C98B]">
                    100%
                  </p>
                  <p className="text-[10px] text-zinc-300 uppercase tracking-wider">
                    {t("Originales", "Authentic")}
                  </p>
                </div>
                <div>
                  <p className="font-serif text-lg lg:text-xl font-semibold text-[#E5C98B]">
                    -40%
                  </p>
                  <p className="text-[10px] text-zinc-300 uppercase tracking-wider">
                    {t("Vs. Retail", "Off Retail")}
                  </p>
                </div>
                <div>
                  <p className="font-serif text-lg lg:text-xl font-semibold text-[#E5C98B]">
                    24h
                  </p>
                  <p className="text-[10px] text-zinc-300 uppercase tracking-wider">
                    {t("Despacho", "Dispatch")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Category Strip */}
      <section className="bg-[#F7F5F0] border-b border-[#E6E3DC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURED_COLLECTIONS.map((col) => (
              <Link
                key={col.es}
                href={col.href}
                className="group bg-white border border-[#E6E3DC] hover:border-[#6B2D38] rounded-sm p-3 flex items-center gap-3.5 transition-all hover:shadow-sm"
              >
                <div className="w-16 h-16 bg-[#F7F5F0] rounded-sm overflow-hidden shrink-0 border border-[#E6E3DC]">
                  <img
                    src={col.image}
                    alt={t(col.es, col.en)}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-serif text-base font-semibold text-zinc-900 group-hover:text-[#6B2D38] truncate">
                    {t(col.es, col.en)}
                  </p>
                  <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                    {col.subtitle}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Value & Trust Strip */}
      <section className="border-b border-[#E6E3DC] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#6B2D38] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                  {t("100% Originales", "100% Authentic")}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {t(
                    "Frascos sellados con código de lote verificable.",
                    "Sealed bottles with verifiable batch codes."
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CreditCard className="w-5 h-5 text-[#6B2D38] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                  {t("Pagos Seguros", "Secure Payments")}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {t(
                    "Tarjetas, Apple Pay y checkout encriptado SSL.",
                    "Cards, Apple Pay & SSL encrypted checkout."
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Truck className="w-5 h-5 text-[#6B2D38] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                  {t("Envíos Asegurados", "Insured Shipping")}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {t(
                    "Tarifas reales de USPS, UPS, FedEx y DHL.",
                    "Live carrier rates from USPS, UPS, FedEx & DHL."
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <BadgePercent className="w-5 h-5 text-[#6B2D38] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                  {t("Hasta 40% DTO.", "Up to 40% OFF")}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {t(
                    "Precios directos sin sobrecosto de tienda física.",
                    "Direct pricing without retail store markups."
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function HomeBestSellersClient({
  displaySellers,
  totalCount,
  liveBrands,
}: {
  displaySellers: Product[];
  totalCount: number;
  liveBrands: string[];
}) {
  const { t } = useLanguage();

  return (
    <>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E6E3DC]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C6D46]">
              {t("Selección Destacada", "Featured Selection")}
            </p>
            <h2 className="font-serif text-3xl font-semibold text-zinc-900 mt-1">
              {t("Los Más Vendidos", "Best Sellers")}
            </h2>
          </div>
          <Link
            href="/catalogo"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6B2D38] hover:underline"
          >
            {t(
              `Ver todo el catálogo (${totalCount} fragancias)`,
              `View full catalog (${totalCount} fragrances)`
            )}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {displaySellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/catalogo"
            className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#18181B] hover:bg-zinc-800 text-white text-sm font-semibold rounded-sm transition-colors"
          >
            {t("Explorar el catálogo completo", "Explore the full catalog")}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-4">
        <div className="border border-[#E6E3DC] bg-[#F7F5F0] rounded-sm p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C6D46]">
              {t("Directorio de Casas Perfumistas", "Fragrance House Directory")}
            </p>
            <span className="text-xs text-zinc-500">
              {t(
                "Haz clic en una casa para ver sus fragancias",
                "Click a house to browse its fragrances"
              )}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {liveBrands.map((brand) => (
              <Link
                key={brand}
                href={`/catalogo?q=${encodeURIComponent(brand)}`}
                className="px-3.5 py-2 bg-white border border-[#E6E3DC] hover:border-[#6B2D38] hover:text-[#6B2D38] text-xs font-semibold tracking-wider text-zinc-800 rounded-sm transition-colors"
              >
                {brand}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
