import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { UiService } from '../../core/ui.service';
import { Usd } from '../usd.pipe';

@Component({
  selector: 'app-cart-drawer',
  imports: [RouterLink, Usd],
  templateUrl: './cart-drawer.html',
  styleUrl: './cart-drawer.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartDrawer {
  protected readonly cart = inject(CartService);
  protected readonly ui = inject(UiService);

  @HostListener('document:keydown.escape')
  protected close(): void {
    this.ui.closeCart();
  }

  protected goToCheckout(): void {
    this.ui.closeCart();
    this.ui.openCheckout();
  }
}
