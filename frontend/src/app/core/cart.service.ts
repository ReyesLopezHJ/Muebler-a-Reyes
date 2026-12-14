import { computed, effect, Injectable, signal } from '@angular/core';
import { Product } from './models';

export interface CartItem {
  product: Product;
  quantity: number;
}

const STORAGE_KEY = 'muebleria-cart-v1';

@Injectable({ providedIn: 'root' })
export class CartService {
  readonly items = signal<CartItem[]>(this.restore());

  readonly count = computed(() =>
    this.items().reduce((total, item) => total + item.quantity, 0),
  );

  readonly subtotal = computed(() =>
    this.items().reduce((total, item) => total + item.quantity * item.product.price, 0),
  );

  readonly isEmpty = computed(() => this.items().length === 0);

  constructor() {
    effect(() => {
      const items = this.items();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      } catch {
      }
    });
  }

  add(product: Product, quantity = 1): void {
    this.items.update((items) => {
      const existing = items.find((item) => item.product.id === product.id);
      if (!existing) {
        return [...items, { product, quantity: this.clamp(product, quantity) }];
      }
      return items.map((item) =>
        item.product.id === product.id
          ? { ...item, product, quantity: this.clamp(product, item.quantity + quantity) }
          : item,
      );
    });
  }

  setQuantity(productId: number, quantity: number): void {
    if (quantity <= 0) {
      this.remove(productId);
      return;
    }
    this.items.update((items) =>
      items.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: this.clamp(item.product, quantity) }
          : item,
      ),
    );
  }

  remove(productId: number): void {
    this.items.update((items) => items.filter((item) => item.product.id !== productId));
  }

  clear(): void {
    this.items.set([]);
  }


  private clamp(product: Product, quantity: number): number {
    const max = product.stock > 0 ? product.stock : 1;
    return Math.min(Math.max(1, quantity), max);
  }

  private restore(): CartItem[] {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      if (!Array.isArray(stored)) return [];
      return stored.filter(
        (item) => item?.product?.id && typeof item.quantity === 'number' && item.quantity > 0,
      );
    } catch {
      return [];
    }
  }
}
