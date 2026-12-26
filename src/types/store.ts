export type FragranceConcentration =
  | "Extrait de Parfum"
  | "Eau de Parfum"
  | "Eau de Toilette"
  | "Attar / Aceite";

export type FragranceGender = "Unisex" | "Hombre" | "Mujer";

export type FragranceCategory =
  | "Árabes & Oud"
  | "Nicho"
  | "Diseñador"
  | "Orientales & Especiados"
  | "Florales & Ámbar"
  | "Sets de Regalo";

export interface ProductVariant {
  id: string;
  sizeMl: number;
  sku: string;
  barcode?: string;
  price: number;
  retailPrice: number;
  weightOz: number;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  brand: string;
  name: string;
  subtitle: string;
  category: FragranceCategory;
  concentration: FragranceConcentration;
  gender: FragranceGender;
  rating: number;
  reviewCount: number;
  image: string;
  badge?: string;
  isBestSeller?: boolean;
  description: string;
  notes: {
    top: string[];
    heart: string[];
    base: string[];
  };
  longevity: string;
  sillage: string;
  origin: string;
  variants: ProductVariant[];
}

export interface CartItem {
  productId: string;
  variantId: string;
  slug: string;
  brand: string;
  name: string;
  image: string;
  sizeMl: number;
  sku: string;
  price: number;
  retailPrice: number;
  weightOz: number;
  quantity: number;
}

export interface ShippingAddress {
  name: string;
  email: string;
  phone: string;
  street1: string;
  street2?: string;
  city: string;
  state: string;
  zip: string;
  country: string;
}

export interface ShippingRate {
  objectId: string;
  provider: string;
  serviceName: string;
  serviceToken: string;
  amount: number;
  currency: string;
  estimatedDays: number;
  durationTerms: string;
  isDemo?: boolean;
}
