import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  sku: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface OrderAddress {
  id: number;
  customer_id: number;
  label: string;
  street: string;
  exterior_number: string | null;
  interior_number: string | null;
  neighborhood: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: number;
}

export interface OrderDetail {
  id: number;
  customer_id: number;
  status: string;
  shipping_address_id: number | null;
  subtotal: number;
  shipping_cost: number;
  total: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  customer_name: string;
  customer_email: string;
  items: OrderItem[];
  shipping_address: OrderAddress | null;
}

export interface ShippingAddressInput {
  street: string;
  city: string;
  state?: string;
  postal_code?: string;
  neighborhood?: string;
}

export interface CreateOrderInput {
  customer: { full_name: string; email: string; phone?: string };
  shipping_address?: ShippingAddressInput;
  shipping_address_id?: number;
  shipping_cost?: number;
  notes?: string;
  items: { product_id: number; quantity: number }[];
}

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);

  create(input: CreateOrderInput): Observable<OrderDetail> {
    return this.http
      .post<{ data: OrderDetail }>('/api/orders', input)
      .pipe(map((res) => res.data));
  }

  get(id: number): Observable<OrderDetail> {
    return this.http
      .get<{ data: OrderDetail }>(`/api/orders/${id}`)
      .pipe(map((res) => res.data));
  }
}
