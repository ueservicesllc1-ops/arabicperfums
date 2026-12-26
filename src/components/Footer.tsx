"use client";

import Link from "next/link";
import { Lock, Truck, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#FAF9F6] border-t border-[#E6E3DC] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1">
            <img
              src="/images/logo-arabic-perfums.png"
              alt="Arabic Perfums"
              className="h-10 w-auto object-contain mb-2"
            />
            <p className="text-sm text-zinc-600 mt-3 leading-relaxed">
              {t(
                "Curaduría directa de casas árabes, nicho y diseñador. Cada frasco se despacha sellado de origen con control de lote y empaque reforzado.",
                "Direct curation of Arabic, niche, and designer fragrance houses. Every bottle ships factory-sealed with verifiable batch codes and reinforced packaging."
              )}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-4">
              {t("Categorías", "Categories")}
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-600">
              <li>
                <Link
                  href="/catalogo?category=%C3%81rabes%20%26%20Oud"
                  className="hover:text-[#6B2D38]"
                >
                  {t("Perfumes Árabes & Oud", "Arabic & Oud Perfumes")}
                </Link>
              </li>
              <li>
                <Link
                  href="/catalogo?category=Nicho"
                  className="hover:text-[#6B2D38]"
                >
                  {t("Alta Perfumería Nicho", "Niche Perfumery")}
                </Link>
              </li>
              <li>
                <Link
                  href="/catalogo?category=Florales%20%26%20%C3%81mbar"
                  className="hover:text-[#6B2D38]"
                >
                  {t("Florales & Ámbar", "Floral & Amber")}
                </Link>
              </li>
              <li>
                <Link
                  href="/catalogo?category=Sets%20de%20Regalo"
                  className="hover:text-[#6B2D38]"
                >
                  {t("Sets de Descubrimiento", "Discovery Gift Sets")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-4">
              {t("Envíos & Pedidos", "Shipping & Orders")}
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-600">
              <li>
                <Link href="/carrito" className="hover:text-[#6B2D38]">
                  {t("Ver carrito de compras", "View shopping bag")}
                </Link>
              </li>
              <li>
                <Link href="/rastreo" className="hover:text-[#6B2D38]">
                  {t("Rastrear mi pedido", "Track my order")}
                </Link>
              </li>
              <li>
                <Link href="/politica-de-envio" className="hover:text-[#6B2D38]">
                  {t("Política de envío y protección", "Shipping & protection policy")}
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-[#6B2D38]">
                  {t("Calcular tarifas de envío", "Calculate shipping rates")}
                </Link>
              </li>
              <li className="text-zinc-500">USPS · UPS · FedEx · DHL</li>
              <li className="text-zinc-500">
                {t("Despacho en 24h hábiles", "Ships within 24 business hours")}
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-4">
              {t("Seguridad & Pagos", "Security & Payments")}
            </h3>
            <div className="space-y-3 text-sm text-zinc-600">
              <p className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#6B2D38]" />
                {t("Checkout encriptado SSL", "SSL encrypted checkout")}
              </p>
              <p className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#6B2D38]" />
                {t("Envíos asegurados con rastreo", "Insured tracked shipping")}
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#6B2D38]" />
                {t("Garantía de devolución 30 días", "30-day return guarantee")}
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-[#E6E3DC] mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>
            © 2026 Arabic Perfums.{" "}
            {t("Todos los derechos reservados.", "All rights reserved.")}
          </p>
          <p>
            {t(
              "Pagos seguros encriptados · Envíos asegurados USPS, UPS, FedEx y DHL",
              "Encrypted secure payments · Insured shipping via USPS, UPS, FedEx & DHL"
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
