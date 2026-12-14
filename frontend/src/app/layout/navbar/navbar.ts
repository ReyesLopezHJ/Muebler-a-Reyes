import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { UiService } from '../../core/ui.service';

interface NavLink {
  label: string;
  path: string;
  fragment?: string;
}

@Component({
  selector: 'app-navbar',
  imports: [RouterLink],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Navbar {
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  protected readonly ui = inject(UiService);

  protected readonly scrolled = signal(false);
  protected readonly menuOpen = signal(false);
  protected readonly logoError = signal(false);

  protected readonly links: NavLink[] = [
    { label: 'Colección', path: '/', fragment: 'coleccion' },
    { label: 'Categorías', path: '/', fragment: 'categorias' },
    { label: 'Ambientes', path: '/', fragment: 'ambientes' },
    { label: 'Visualiza 3D', path: '/visualiza-tu-espacio' },
    { label: 'Historia', path: '/', fragment: 'historia' },
    { label: 'Contacto', path: '/', fragment: 'contacto' },
  ];

  @HostListener('window:scroll')
  protected onScroll(): void {
    this.scrolled.set(window.scrollY > 24);
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected openCart(): void {
    this.closeMenu();
    this.ui.openCart();
  }

  protected openLogin(): void {
    this.closeMenu();
    this.ui.openLogin();
  }

  protected openAdmin(): void {
    this.closeMenu();
    this.ui.openAdmin();
  }

  protected logout(): void {
    this.auth.logout();
    this.closeMenu();
  }
}
