import { NextRequest, NextResponse } from "next/server";
import {
  calculateParcelWeightOz,
  fetchShippoRates,
  validateShippoAddress,
} from "@/lib/shippo";
import { ShippingAddress } from "@/types/store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const address = body.address as ShippingAddress;
    const items = (body.items || []) as { weightOz: number; quantity: number }[];

    if (!address || !address.street1 || !address.city || !address.zip) {
      return NextResponse.json(
        { error: "Completa la dirección de envío (calle, ciudad y código postal)." },
        { status: 400 }
      );
    }

    const totalWeightOz = calculateParcelWeightOz(items);
    const [addressValidation, result] = await Promise.all([
      validateShippoAddress(address),
      fetchShippoRates(address, totalWeightOz),
    ]);

    return NextResponse.json({
      rates: result.rates,
      mode: result.mode,
      parcelWeightOz: totalWeightOz,
      addressValidation,
    });
  } catch (error) {
    console.error("Shippo rates error:", error);
    return NextResponse.json(
      { error: "No se pudieron calcular las tarifas de envío en este momento." },
      { status: 500 }
    );
  }
}
