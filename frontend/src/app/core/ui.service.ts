import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class UiService {
  readonly cartOpen = signal(false);
  readonly checkoutOpen = signal(false);
  readonly loginOpen = signal(false);
  readonly adminOpen = signal(false);

  openCart(): void {
    this.cartOpen.set(true);
  }

  closeCart(): void {
    this.cartOpen.set(false);
  }

  openCheckout(): void {
    this.checkoutOpen.set(true);
  }

  closeCheckout(): void {
    this.checkoutOpen.set(false);
  }

  openLogin(): void {
    this.loginOpen.set(true);
  }

  closeLogin(): void {
    this.loginOpen.set(false);
  }

  openAdmin(): void {
    this.adminOpen.set(true);
  }

  closeAdmin(): void {
    this.adminOpen.set(false);
  }
}
