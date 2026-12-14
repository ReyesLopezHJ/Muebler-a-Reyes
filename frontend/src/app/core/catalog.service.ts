import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { Category, Product } from './models';

export interface ProductQuery {
  category?: string;
  q?: string;
  limit?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'name';
}

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);

  getCategories(): Observable<Category[]> {
    return this.http
      .get<{ data: Category[] }>('/api/categories')
      .pipe(
        map((res) => res.data),
        catchError(() => of([])),
      );
  }

  getProducts(query: ProductQuery = {}): Observable<Product[]> {
    let params = new HttpParams();
    if (query.category) params = params.set('category', query.category);
    if (query.q) params = params.set('q', query.q);
    if (query.limit) params = params.set('limit', query.limit);
    if (query.sort) params = params.set('sort', query.sort);

    return this.http
      .get<{ data: Product[] }>('/api/products', { params })
      .pipe(
        map((res) => res.data),
        catchError(() => of([])),
      );
  }
}
