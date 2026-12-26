import { ShippingAddress, ShippingRate } from "@/types/store";

const SHIPPO_API_BASE = "https://api.goshippo.com";

export function isShippoConfigured(): boolean {
  const key = process.env.SHIPPO_API_KEY;
  return Boolean(key && !key.includes("reemplaza"));
}

export function getShippingHandlingFeeUsd(): number {
  const raw = parseFloat(process.env.SHIPPING_HANDLING_FEE_USD || "2");
  return Number.isFinite(raw) && raw >= 0 ? raw : 2;
}

export function getOriginAddress() {
  return {
    name: process.env.STORE_ORIGIN_NAME || "Arabic Perfums",
    street1: process.env.STORE_ORIGIN_STREET1 || "1200 Brickell Ave, Suite 400",
    city: process.env.STORE_ORIGIN_CITY || "Miami",
    state: process.env.STORE_ORIGIN_STATE || "FL",
    zip: process.env.STORE_ORIGIN_ZIP || "33131",
    country: process.env.STORE_ORIGIN_COUNTRY || "US",
    phone: process.env.STORE_ORIGIN_PHONE || "+13055550199",
    email: process.env.STORE_ORIGIN_EMAIL || "envios@maisonaloud.com",
  };
}

export function calculateParcelWeightOz(
  items: { weightOz: number; quantity: number }[]
): number {
  const productWeight = items.reduce(
    (sum, item) => sum + item.weightOz * item.quantity,
    0
  );
  // 4 oz for double-walled protective glass packaging
  return Math.max(8, Math.round((productWeight + 4) * 10) / 10);
}

interface ShippoApiRate {
  object_id: string;
  provider: string;
  amount: string;
  currency: string;
  estimated_days?: number;
  duration_terms?: string;
  servicelevel?: {
    name?: string;
    token?: string;
  };
}

export interface ShippoAddressValidationResult {
  isValid: boolean;
  messages: string[];
  normalizedAddress?: {
    street1: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  mode: "live" | "demo";
}

export async function validateShippoAddress(
  destination: ShippingAddress
): Promise<ShippoAddressValidationResult> {
  if (!isShippoConfigured()) {
    return {
      isValid: Boolean(destination.street1 && destination.city && destination.zip),
      messages: [],
      mode: "demo",
    };
  }

  const apiKey = process.env.SHIPPO_API_KEY!;
  const response = await fetch(`${SHIPPO_API_BASE}/addresses/`, {
    method: "POST",
    headers: {
      Authorization: `ShippoToken ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: destination.name || "Cliente",
      street1: destination.street1,
      street2: destination.street2 || "",
      city: destination.city,
      state: destination.state,
      zip: destination.zip,
      country: destination.country || "US",
      phone: destination.phone || "",
      email: destination.email || "",
      validate: true,
    }),
  });

  if (!response.ok) {
    return {
      isValid: true,
      messages: [],
      mode: "live",
    };
  }

  const data = await response.json();
  const validation = data.validation_results;
  const isValid = validation?.is_valid !== false;
  const messages: string[] = (validation?.messages || []).map(
    (m: { text?: string }) => m.text || "Verifica los datos de tu dirección."
  );

  return {
    isValid,
    messages,
    normalizedAddress: isValid
      ? {
          street1: data.street1 || destination.street1,
          city: data.city || destination.city,
          state: data.state || destination.state,
          zip: data.zip || destination.zip,
          country: data.country || destination.country,
        }
      : undefined,
    mode: "live",
  };
}

export async function fetchShippoRates(
  destination: ShippingAddress,
  totalWeightOz: number
): Promise<{ rates: ShippingRate[]; mode: "live" | "demo" }> {
  if (isShippoConfigured()) {
    const apiKey = process.env.SHIPPO_API_KEY!;
    const response = await fetch(`${SHIPPO_API_BASE}/shipments/`, {
      method: "POST",
      headers: {
        Authorization: `ShippoToken ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        address_from: getOriginAddress(),
        address_to: {
          name: destination.name,
          street1: destination.street1,
          street2: destination.street2 || "",
          city: destination.city,
          state: destination.state,
          zip: destination.zip,
          country: destination.country || "US",
          phone: destination.phone,
          email: destination.email,
        },
        parcels: [
          {
            length: "9",
            width: "7",
            height: "5",
            distance_unit: "in",
            weight: String(totalWeightOz),
            mass_unit: "oz",
          },
        ],
        async: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Shippo API error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    const rawRates: ShippoApiRate[] = data.rates || [];

    const mapped: ShippingRate[] = rawRates
      .map((r) => ({
        objectId: r.object_id,
        provider: r.provider,
        serviceName: r.servicelevel?.name || "Envío Estándar",
        serviceToken: r.servicelevel?.token || "standard",
        amount: parseFloat(r.amount),
        currency: r.currency || "USD",
        estimatedDays: r.estimated_days || 4,
        durationTerms:
          r.duration_terms ||
          `Entrega estimada en ${r.estimated_days || 4} días hábiles`,
        isDemo: false,
      }))
      .sort((a, b) => a.amount - b.amount)
      .slice(0, 5);

    if (mapped.length > 0) {
      return { rates: mapped, mode: "live" };
    }
  }

  // Fallback estructurado basado en peso cuando no hay API key de Shippo configurada
  const weightFactor = Math.max(0, (totalWeightOz - 12) * 0.18);
  const isInternational =
    destination.country && destination.country.toUpperCase() !== "US";

  const demoRates: ShippingRate[] = isInternational
    ? [
        {
          objectId: "demo_shippo_dhl_intl",
          provider: "DHL Express",
          serviceName: "DHL Express Worldwide (Asegurado)",
          serviceToken: "dhl_express_worldwide",
          amount: Math.round((28.5 + weightFactor * 1.6) * 100) / 100,
          currency: "USD",
          estimatedDays: 4,
          durationTerms: "3–5 días hábiles internacionales con rastreo completo",
          isDemo: true,
        },
        {
          objectId: "demo_shippo_ups_intl",
          provider: "UPS",
          serviceName: "UPS Worldwide Expedited",
          serviceToken: "ups_worldwide_expedited",
          amount: Math.round((34.0 + weightFactor * 1.8) * 100) / 100,
          currency: "USD",
          estimatedDays: 3,
          durationTerms: "2–4 días hábiles con despacho aduanero incluido",
          isDemo: true,
        },
      ]
    : [
        {
          objectId: "demo_shippo_usps_ground",
          provider: "USPS",
          serviceName: "USPS Ground Advantage (Asegurado)",
          serviceToken: "usps_ground_advantage",
          amount: Math.round((7.9 + weightFactor) * 100) / 100,
          currency: "USD",
          estimatedDays: 5,
          durationTerms: "3–5 días hábiles · Ideal para perfumería en vidrio",
          isDemo: true,
        },
        {
          objectId: "demo_shippo_usps_priority",
          provider: "USPS",
          serviceName: "USPS Priority Mail",
          serviceToken: "usps_priority",
          amount: Math.round((11.4 + weightFactor * 1.1) * 100) / 100,
          currency: "USD",
          estimatedDays: 3,
          durationTerms: "2–3 días hábiles · Seguro incluido hasta $100",
          isDemo: true,
        },
        {
          objectId: "demo_shippo_ups_ground",
          provider: "UPS",
          serviceName: "UPS Ground",
          serviceToken: "ups_ground",
          amount: Math.round((13.2 + weightFactor * 1.15) * 100) / 100,
          currency: "USD",
          estimatedDays: 3,
          durationTerms: "2–4 días hábiles · Seguimiento en tiempo real",
          isDemo: true,
        },
        {
          objectId: "demo_shippo_fedex_2day",
          provider: "FedEx",
          serviceName: "FedEx 2Day Express",
          serviceToken: "fedex_2_day",
          amount: Math.round((21.5 + weightFactor * 1.35) * 100) / 100,
          currency: "USD",
          estimatedDays: 2,
          durationTerms: "Entrega garantizada en 2 días hábiles",
          isDemo: true,
        },
      ];

  return { rates: demoRates, mode: "demo" };
}

export async function purchaseShippoLabel(rateObjectId: string) {
  if (isShippoConfigured() && !rateObjectId.startsWith("demo_")) {
    const apiKey = process.env.SHIPPO_API_KEY!;
    const response = await fetch(`${SHIPPO_API_BASE}/transactions/`, {
      method: "POST",
      headers: {
        Authorization: `ShippoToken ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        rate: rateObjectId,
        label_file_type: "PDF",
        async: false,
      }),
    });

    if (response.ok) {
      const tx = await response.json();
      return {
        status: tx.status as string,
        trackingNumber: tx.tracking_number as string,
        trackingUrl: tx.tracking_url_provider as string,
        labelUrl: tx.label_url as string,
        mode: "live" as const,
      };
    }
  }

  return {
    status: "SUCCESS",
    trackingNumber: `940011189922384${Math.floor(10000 + Math.random() * 89999)}`,
    trackingUrl: "/rastreo",
    labelUrl: "",
    mode: "demo" as const,
  };
}
