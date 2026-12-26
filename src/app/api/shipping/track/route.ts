import { NextRequest, NextResponse } from "next/server";
import { isShippoConfigured } from "@/lib/shippo";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const carrier = (searchParams.get("carrier") || "usps").toLowerCase();
  const tracking = searchParams.get("tracking")?.trim();

  if (!tracking) {
    return NextResponse.json(
      { error: "Ingresa un número de guía para rastrear." },
      { status: 400 }
    );
  }

  if (isShippoConfigured() && !tracking.startsWith("940011189922384")) {
    try {
      const res = await fetch(
        `https://api.goshippo.com/tracks/${encodeURIComponent(carrier)}/${encodeURIComponent(tracking)}`,
        {
          headers: {
            Authorization: `ShippoToken ${process.env.SHIPPO_API_KEY}`,
          },
        }
      );

      if (res.ok) {
        const data = await res.json();
        return NextResponse.json({
          mode: "live",
          carrier: data.carrier,
          trackingNumber: data.tracking_number,
          eta: data.eta,
          status: data.tracking_status?.status || "TRANSIT",
          statusDetails: data.tracking_status?.status_details || "En tránsito",
          history: (data.tracking_history || []).map(
            (h: {
              status: string;
              status_details: string;
              status_date: string;
              location?: { city?: string; state?: string };
            }) => ({
              status: h.status,
              details: h.status_details,
              date: h.status_date,
              location: [h.location?.city, h.location?.state]
                .filter(Boolean)
                .join(", "),
            })
          ),
        });
      }
    } catch (error) {
      console.error("Shippo tracking error:", error);
    }
  }

  // Respuesta estructurada de demostración
  const now = new Date();
  const hoursAgo = (h: number) =>
    new Date(now.getTime() - h * 3600 * 1000).toISOString();

  return NextResponse.json({
    mode: "demo",
    carrier: carrier.toUpperCase(),
    trackingNumber: tracking,
    eta: new Date(now.getTime() + 2 * 86400 * 1000).toISOString(),
    status: "TRANSIT",
    statusDetails: "En tránsito hacia el centro de distribución de destino",
    history: [
      {
        status: "TRANSIT",
        details: "Paquete escaneado en centro regional de clasificación",
        date: hoursAgo(4),
        location: "Orlando, FL",
      },
      {
        status: "TRANSIT",
        details: "Recibido por la transportadora y en ruta asegurada",
        date: hoursAgo(18),
        location: "Miami, FL",
      },
      {
        status: "PRE_TRANSIT",
        details: "Etiqueta Shippo generada y empaque verificado (botella protegida)",
        date: hoursAgo(26),
        location: "Miami, FL",
      },
    ],
  });
}
