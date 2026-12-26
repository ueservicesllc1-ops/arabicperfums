import { NextRequest, NextResponse } from "next/server";
import { getCatalogAndMissingPhotos } from "@/lib/catalog";

function escapeCsvField(value: string): string {
  const normalized = value.replace(/\r?\n|\r/g, " ").trim();
  if (
    normalized.includes(",") ||
    normalized.includes('"') ||
    normalized.includes("\n")
  ) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

function resolvePublicBaseUrl(req: NextRequest): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (
    envUrl &&
    envUrl.startsWith("https://") &&
    !envUrl.includes("localhost") &&
    !envUrl.includes("tu-dominio") &&
    !envUrl.includes("reemplaza")
  ) {
    return envUrl.replace(/\/+$/, "");
  }

  const forwardedHost = req.headers.get("x-forwarded-host");
  const host = forwardedHost || req.headers.get("host");
  if (host && !host.includes("localhost")) {
    const proto = req.headers.get("x-forwarded-proto") || "https";
    return `${proto}://${host}`.replace(/\/+$/, "");
  }

  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }

  return "https://arabicperfums-production.up.railway.app";
}

export async function GET(req: NextRequest) {
  try {
    // Protección opcional si el usuario define META_FEED_TOKEN en variables de entorno
    const feedToken = process.env.META_FEED_TOKEN?.trim();
    if (feedToken) {
      const { searchParams } = new URL(req.url);
      if (searchParams.get("token") !== feedToken) {
        return new NextResponse("Unauthorized", { status: 401 });
      }
    }

    const baseUrl = resolvePublicBaseUrl(req);
    const { products } = await getCatalogAndMissingPhotos({
      bypassCache: true,
    });

    const headers = [
      "id",
      "title",
      "description",
      "availability",
      "condition",
      "price",
      "link",
      "image_link",
      "brand",
    ];

    const rows: string[] = [headers.join(",")];

    for (const product of products) {
      const variant = product.variants[0];
      if (!variant || variant.price <= 0 || !product.image) {
        continue;
      }

      const availability = variant.stock > 0 ? "in stock" : "out of stock";
      const price = `${variant.price.toFixed(2)} USD`;
      const link = `${baseUrl}/perfume/${product.slug}`;
      const imageLink = product.image.startsWith("/")
        ? `${baseUrl}${product.image}`
        : product.image;

      const row = [
        escapeCsvField(product.id),
        escapeCsvField(product.name.slice(0, 200)),
        escapeCsvField((product.description || product.subtitle || product.name).slice(0, 5000)),
        escapeCsvField(availability),
        "new",
        escapeCsvField(price),
        escapeCsvField(link),
        escapeCsvField(imageLink),
        escapeCsvField(product.brand),
      ].join(",");

      rows.push(row);
    }

    const csvContent = "\uFEFF" + rows.join("\r\n");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'inline; filename="meta-catalog.csv"',
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("Meta catalog CSV error:", error);
    return new NextResponse("Error generating Meta catalog feed", {
      status: 500,
    });
  }
}
