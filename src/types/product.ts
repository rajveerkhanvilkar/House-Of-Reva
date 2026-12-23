export interface ProductImageItem {
  url: string;
  path?: string | null;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  mrp?: number | null;
  discount_percent?: number | null;
  description: string;
  image_url: string;
  image_path?: string | null;
  images?: ProductImageItem[];
  category: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductInput {
  name: string;
  price: number;
  mrp?: number | null;
  discount_percent?: number | null;
  description: string;
  image_url: string;
  image_path?: string | null;
  images?: ProductImageItem[];
  category: string;
  is_published: boolean;
}

export type PriceSortOrder = "newest" | "price-asc" | "price-desc";
