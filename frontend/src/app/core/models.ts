

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  parent_id: number | null;
  product_count: number;
  children: Category[];
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price: number | null;
  stock: number;
  material: string | null;
  color: string | null;
  width_cm: number | null;
  height_cm: number | null;
  depth_cm: number | null;
  category_id: number;
  category_name: string;
  category_slug: string;
  main_image: string | null;
  avg_rating: number | null;
  review_count: number;
}

export interface ThemeColors {
  carbon: string;
  nogal: string;
  bosque: string;
  marfil: string;
  arena: string;
}
