import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AdminPanel } from './admin/admin-panel/admin-panel';
import { LoginModal } from './auth/login-modal/login-modal';
import { CheckoutModal } from './checkout/checkout-modal/checkout-modal';
import { ThemeService } from './core/theme.service';
import { WHATSAPP_URL } from './core/site-config';
import { Footer } from './layout/footer/footer';
import { Navbar } from './layout/navbar/navbar';
import { CartDrawer } from './shared/cart-drawer/cart-drawer';

@Component({
  selector: 'app-root',
  imports: [Navbar, Footer, RouterOutlet, LoginModal, AdminPanel, CartDrawer, CheckoutModal],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly theme = inject(ThemeService);

  protected readonly whatsappUrl = WHATSAPP_URL;

  constructor() {
    this.theme.load();
  }
}
