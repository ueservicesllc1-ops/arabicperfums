import Link from "next/link";
import { Lock, Truck, ShieldCheck } from "lucide-react";

export function Footer() {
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
              Curaduría directa de casas árabes, nicho y diseñador. Cada frasco
              se despacha sellado de origen con control de lote y empaque
              reforzado.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-4">
              Categorías
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-600">
              <li>
                <Link href="/catalogo?category=%C3%81rabes%20%26%20Oud" className="hover:text-[#6B2D38]">
                  Perfumes Árabes &amp; Oud
                </Link>
              </li>
              <li>
                <Link href="/catalogo?category=Nicho" className="hover:text-[#6B2D38]">
                  Alta Perfumería Nicho
                </Link>
              </li>
              <li>
                <Link href="/catalogo?category=Florales%20%26%20%C3%81mbar" className="hover:text-[#6B2D38]">
                  Florales &amp; Ámbar
                </Link>
              </li>
              <li>
                <Link href="/catalogo?category=Sets%20de%20Regalo" className="hover:text-[#6B2D38]">
                  Sets de Descubrimiento
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-4">
              Envíos &amp; Pedidos
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-600">
              <li>
                <Link href="/carrito" className="hover:text-[#6B2D38]">
                  Ver carrito de compras
                </Link>
              </li>
              <li>
                <Link href="/rastreo" className="hover:text-[#6B2D38]">
                  Rastrear mi pedido
                </Link>
              </li>
              <li>
                <Link href="/politica-de-envio" className="hover:text-[#6B2D38]">
                  Política de envío y protección
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-[#6B2D38]">
                  Calcular tarifas de envío
                </Link>
              </li>
              <li className="text-zinc-500">USPS · UPS · FedEx · DHL</li>
              <li className="text-zinc-500">Despacho en 24h hábiles</li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-4">
              Seguridad &amp; Pagos
            </h3>
            <div className="space-y-3 text-sm text-zinc-600">
              <p className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#6B2D38]" />
                Checkout encriptado SSL
              </p>
              <p className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#6B2D38]" />
                Envíos asegurados con rastreo
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#6B2D38]" />
                Garantía de devolución 30 días
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-[#E6E3DC] mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© 2026 Arabic Perfums. Todos los derechos reservados.</p>
          <p>Pagos seguros encriptados · Envíos asegurados USPS, UPS, FedEx y DHL</p>
        </div>
      </div>
    </footer>
  );
}
