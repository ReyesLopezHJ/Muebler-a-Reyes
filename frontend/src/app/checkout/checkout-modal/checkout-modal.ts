import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { CartService } from '../../core/cart.service';
import { UiService } from '../../core/ui.service';
import { Usd } from '../../shared/usd.pipe';

interface CheckoutDraft {
  customer: { full_name: string; email: string; phone: string };
  address: { street: string; city: string; state: string; postal_code: string; neighborhood: string };
  notes: string;
}

interface CheckoutForm {
  fullName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  province: string;
  postalCode: string;
  neighborhood: string;
  notes: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Component({
  selector: 'app-checkout-modal',
  imports: [Usd],
  templateUrl: './checkout-modal.html',
  styleUrl: './checkout-modal.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutModal {
  protected readonly ui = inject(UiService);
  protected readonly cart = inject(CartService);

  protected readonly step = signal<'datos' | 'resumen'>('datos');
  protected readonly draft = signal<CheckoutDraft | null>(null);
  protected readonly error = signal('');

  @HostListener('document:keydown.escape')
  protected close(): void {
    this.ui.closeCheckout();
    this.reset();
  }

  protected continue(event: Event, form: CheckoutForm): void {
    event.preventDefault();
    this.error.set('');

    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();
    const street = form.street.trim();
    const city = form.city.trim();

    if (fullName.length < 3) {
      this.error.set('Escribe tu nombre completo');
      return;
    }
    if (!EMAIL_RE.test(email)) {
      this.error.set('Email inválido');
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      this.error.set('Celular inválido');
      return;
    }
    if (street.length < 5) {
      this.error.set('Escribe la dirección de entrega (calle y número)');
      return;
    }
    if (city.length < 2) {
      this.error.set('Escribe la ciudad');
      return;
    }

    this.draft.set({
      customer: { full_name: fullName, email, phone },
      address: {
        street,
        city,
        state: form.province.trim(),
        postal_code: form.postalCode.trim(),
        neighborhood: form.neighborhood.trim(),
      },
      notes: form.notes.trim(),
    });
    this.step.set('resumen');
    this.scrollToTop();
  }

  protected edit(): void {
    this.step.set('datos');
    this.scrollToTop();
  }

  private scrollToTop(): void {
    document.querySelector('.checkout-shell')?.scrollTo({ top: 0 });
  }

  private reset(): void {
    this.step.set('datos');
    this.draft.set(null);
    this.error.set('');
  }
}
