import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { GOOGLE_CLIENT_ID } from '../../core/site-config';
import { UiService } from '../../core/ui.service';

type Mode = 'login' | 'recover' | 'reset';

const HEADINGS: Record<Mode, { title: string; hint: string }> = {
  login: { title: 'Acceso', hint: 'Para clientes y administradores.' },
  recover: { title: 'Recuperar acceso', hint: 'Te enviaremos un enlace para restablecer tu contraseña.' },
  reset: { title: 'Nueva contraseña', hint: 'Elige una contraseña de al menos 6 caracteres.' },
};

declare const google: {
  accounts: {
    id: {
      initialize: (config: {
        client_id: string;
        callback: (response: { credential: string }) => void;
      }) => void;
      prompt: () => void;
    };
  };
};

@Component({
  selector: 'app-login-modal',
  templateUrl: './login-modal.html',
  styleUrl: './login-modal.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginModal {
  private readonly auth = inject(AuthService);
  private readonly document = inject(DOCUMENT);
  protected readonly ui = inject(UiService);

  protected readonly mode = signal<Mode>('login');
  protected readonly headings = HEADINGS;
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly devResetUrl = signal<string | null>(null);
  protected readonly resetToken = signal('');
  protected readonly loading = signal(false);
  protected readonly googleClientId = GOOGLE_CLIENT_ID;

  constructor() {
    const view = this.document.defaultView;
    if (view) {
      const url = new URL(view.location.href);
      const token = url.searchParams.get('reset');
      if (token) {
        this.resetToken.set(token);
        this.mode.set('reset');
        this.ui.openLogin();

        url.searchParams.delete('reset');
        view.history.replaceState({}, '', url);
      }
    }

    if (this.googleClientId) this.loadGoogleScript();
  }

  @HostListener('document:keydown.escape')
  protected close(): void {
    this.ui.closeLogin();
    this.mode.set('login');
    this.error.set('');
    this.message.set('');
    this.devResetUrl.set(null);
  }

  protected setMode(mode: Mode): void {
    this.mode.set(mode);
    this.error.set('');
    this.message.set('');
    this.devResetUrl.set(null);
  }

  protected submit(event: Event, email: string, password: string): void {
    event.preventDefault();

    if (!email || !password) {
      this.error.set('Escribe tu email y contraseña');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.auth.login(email.trim(), password).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.ui.closeLogin();
        if (res.data.user.role === 'admin') this.ui.openAdmin();
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.error ?? 'No se pudo iniciar sesión');
      },
    });
  }

  protected signInWithGoogle(): void {
    if (!this.googleClientId || typeof google === 'undefined') return;
    google.accounts.id.prompt();
  }

  private loadGoogleScript(): void {
    const script = this.document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.addEventListener('load', () => this.initGoogle());
    this.document.head.appendChild(script);
  }

  private initGoogle(): void {
    const clientId = this.googleClientId;
    if (!clientId) return;

    google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => this.googleLogin(response.credential),
    });
  }

  private googleLogin(credential: string): void {
    this.loading.set(true);
    this.error.set('');

    this.auth.googleLogin(credential).subscribe({
      next: () => {
        this.loading.set(false);
        this.ui.closeLogin();
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.error ?? 'No se pudo continuar con Google');
      },
    });
  }

  protected recover(event: Event, email: string): void {
    event.preventDefault();

    if (!email.trim()) {
      this.error.set('Escribe tu email');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.devResetUrl.set(null);

    this.auth.requestPasswordReset(email.trim()).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.message.set(res.message);
        this.devResetUrl.set(res.reset_url ?? null);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.error ?? 'No se pudo solicitar la recuperación');
      },
    });
  }

  protected reset(event: Event, password: string, confirmation: string): void {
    event.preventDefault();

    if (!password || password.length < 6) {
      this.error.set('La contraseña debe tener al menos 6 caracteres');
      return;
    }
    if (password !== confirmation) {
      this.error.set('Las contraseñas no coinciden');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.auth.resetPassword(this.resetToken(), password).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.message.set(res.message);
        this.mode.set('login');
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.error ?? 'No se pudo actualizar la contraseña');
      },
    });
  }
}
