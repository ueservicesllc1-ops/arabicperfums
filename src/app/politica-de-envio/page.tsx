import Link from "next/link";
import { ShieldAlert, ShieldCheck, Truck, ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Política de Envío y Protección de Paquetes | Arabic Perfums",
  description:
    "Detalles sobre envíos asegurados, tarifa de manejo y protección opcional de paquetes en doble burbuja.",
};

export default function PoliticaDeEnvioPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Link
        href="/catalogo"
        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 hover:text-zinc-900 mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Volver al catálogo
      </Link>

      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8C6D46]">
        Información de Logística
      </p>
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 mt-1 mb-8">
        Política de Envío y Protección de Paquetes
      </h1>

      <div className="space-y-6 text-sm text-zinc-700 leading-relaxed">
        <section className="bg-white border border-[#E6E3DC] rounded-sm p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-zinc-900 font-semibold text-base">
            <Truck className="w-5 h-5 text-[#6B2D38]" />
            <h2>1. Despacho, Tarifas de Envío y Manejo por Pedido</h2>
          </div>
          <p>
            Todos los pedidos se despachan desde nuestro almacén en{" "}
            <strong>Garfield, NJ (07026)</strong> dentro de las siguientes 24
            horas hábiles tras confirmarse el pago.
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Cotización en tiempo real:</strong> Trabajamos
              con USPS, UPS, FedEx y DHL según el destino y el peso del paquete.
            </li>
            <li>
              <strong>Envío estándar gratis desde $99 USD:</strong> Aplica
              automáticamente para opciones de envío estándar cuando el subtotal
              del pedido alcanza o supera los $99 USD.
            </li>
            <li>
              <strong>Tarifa única de manejo ($2.00 USD por pedido):</strong>{" "}
              Cubre la preparación logística, etiquetado y sellado de la orden
              completa (sin importar la cantidad de frascos).
            </li>
          </ul>
        </section>

        <section className="bg-[#F7F5F0] border border-[#E6E3DC] rounded-sm p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-zinc-900 font-semibold text-base">
            <ShieldCheck className="w-5 h-5 text-[#1F4E3D]" />
            <h2>2. Protección de Paquete en Burbujas ($5.00 USD)</h2>
          </div>
          <p>
            Los perfumes vienen en frascos de vidrio y cajas de presentación
            delicadas. En pedidos de <strong>$99 USD o más</strong> (que
            califican para envío estándar gratuito), puedes activar la opción{" "}
            <strong>Protección de Paquete en Burbujas ($5.00 USD)</strong> en el
            checkout (en pedidos menores a $99 USD donde ya abonas el envío, este
            cargo adicional no se aplica):
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              Recubrimos cada caja y frasco con{" "}
              <strong>doble capa de plástico burbuja de alta densidad</strong> y
              material amortiguador interno.
            </li>
            <li>
              Garantizamos que tu pedido llegue intacto, sin esquinas aplastadas
              ni daños en el cristal.
            </li>
            <li>
              En caso de cualquier daño durante el tránsito contando con esta
              protección, gestionamos la reposición o reembolso correspondiente.
            </li>
          </ul>
        </section>

        <section className="bg-amber-50/70 border border-amber-200 rounded-sm p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-amber-950 font-semibold text-base">
            <ShieldAlert className="w-5 h-5 text-amber-700" />
            <h2>3. Envíos sin Protección en Burbujas</h2>
          </div>
          <p className="text-amber-950">
            Si el cliente decide <strong>no seleccionar</strong> la Protección de
            Paquete en Burbujas ($5.00 USD) al momento de finalizar la compra,
            el pedido se envía en empaque estándar de paquetería. Bajo esa
            modalidad,{" "}
            <strong>
              las cajas exteriores pueden llegar golpeadas o dañadas por el
              manejo de la transportadora y Arabic Perfums no se responsabiliza
              por daños estéticos en las cajas ni roturas ocasionadas durante el
              tránsito
            </strong>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
