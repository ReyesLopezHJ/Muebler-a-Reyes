import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

export interface AdminImage {
  id: number;
  product_id: number;
  url: string;
  alt_text: string | null;
  position: number;
  is_main: number;
}

export interface AdminVariant {
  id: number;
  product_id: number;
  name: string;
  color: string | null;
  price: number | null;
  stock: number;
  is_active: number;
  sort_order: number;
}

export interface VariantInput {
  name: string;
  color?: string | null;
  price?: number | null;
  stock?: number;
}

export interface AdminProduct {
  id: number;
  sku: string;
  name: string;
  slug: string;
  description: string | null;
  category_id: number;
  category_name: string;
  price: number;
  compare_at_price: number | null;
  stock: number;
  material: string | null;
  color: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
  images: AdminImage[];
  variants: AdminVariant[];
}

export interface ProductInput {
  name: string;
  category_id: number;
  price: number;
  stock: number;
  material?: string | null;
  color?: string | null;
  description?: string | null;
  compare_at_price?: number | null;
}

export type ProductChanges = Partial<Omit<ProductInput, 'name'>> & { is_active?: boolean };

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  list(): Observable<AdminProduct[]> {
    return this.http
      .get<{ data: AdminProduct[] }>('/api/admin/products')
      .pipe(map((res) => res.data));
  }

  create(input: ProductInput): Observable<AdminProduct> {
    return this.http
      .post<{ data: AdminProduct }>('/api/admin/products', input)
      .pipe(map((res) => res.data));
  }

  update(id: number, changes: ProductChanges): Observable<AdminProduct> {
    return this.http
      .patch<{ data: AdminProduct }>(`/api/admin/products/${id}`, changes)
      .pipe(map((res) => res.data));
  }

  deactivate(id: number): Observable<AdminProduct> {
    return this.http
      .delete<{ data: AdminProduct }>(`/api/admin/products/${id}`)
      .pipe(map((res) => res.data));
  }

  addImage(productId: number, data: string, altText?: string): Observable<AdminImage[]> {
    return this.http
      .post<{ data: AdminImage[] }>(`/api/admin/products/${productId}/images`, {
        data,
        alt_text: altText,
      })
      .pipe(map((res) => res.data));
  }

  updateImage(
    productId: number,
    imageId: number,
    changes: { is_main?: boolean; alt_text?: string },
  ): Observable<AdminImage[]> {
    return this.http
      .patch<{ data: AdminImage[] }>(
        `/api/admin/products/${productId}/images/${imageId}`,
        changes,
      )
      .pipe(map((res) => res.data));
  }

  deleteImage(productId: number, imageId: number): Observable<AdminImage[]> {
    return this.http
      .delete<{ data: AdminImage[] }>(`/api/admin/products/${productId}/images/${imageId}`)
      .pipe(map((res) => res.data));
  }

  addVariant(productId: number, input: VariantInput): Observable<AdminVariant[]> {
    return this.http
      .post<{ data: AdminVariant[] }>(`/api/admin/products/${productId}/variants`, input)
      .pipe(map((res) => res.data));
  }

  updateVariant(
    productId: number,
    variantId: number,
    changes: Partial<VariantInput> & { is_active?: boolean },
  ): Observable<AdminVariant[]> {
    return this.http
      .patch<{ data: AdminVariant[] }>(
        `/api/admin/products/${productId}/variants/${variantId}`,
        changes,
      )
      .pipe(map((res) => res.data));
  }

  deleteVariant(productId: number, variantId: number): Observable<AdminVariant[]> {
    return this.http
      .delete<{ data: AdminVariant[] }>(`/api/admin/products/${productId}/variants/${variantId}`)
      .pipe(map((res) => res.data));
  }
}
