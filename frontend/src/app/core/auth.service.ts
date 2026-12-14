import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';

export type UserRole = 'cliente' | 'admin';

export interface SessionUser {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
}

interface LoginResponse {
  data: { token: string; user: SessionUser };
}

const STORAGE_KEY = 'muebleria-session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly token = signal<string | null>(null);
  readonly user = signal<SessionUser | null>(null);

  readonly isLoggedIn = computed(() => this.user() !== null);
  readonly isAdmin = computed(() => this.user()?.role === 'admin');

  constructor() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      if (stored?.token && stored?.user) {
        this.token.set(stored.token);
        this.user.set(stored.user);
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>('/api/auth/login', { email, password })
      .pipe(tap((res) => this.saveSession(res)));
  }


  googleLogin(credential: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>('/api/auth/google', { credential })
      .pipe(tap((res) => this.saveSession(res)));
  }


  requestPasswordReset(email: string): Observable<{ message: string; reset_url?: string }> {
    return this.http
      .post<{ data: { message: string; reset_url?: string } }>('/api/auth/password/request', {
        email,
      })
      .pipe(map((res) => res.data));
  }


  resetPassword(token: string, password: string): Observable<{ message: string }> {
    return this.http
      .post<{ data: { message: string } }>('/api/auth/password/reset', { token, password })
      .pipe(map((res) => res.data));
  }

  logout(): void {
    this.token.set(null);
    this.user.set(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  private saveSession(res: LoginResponse): void {
    this.token.set(res.data.token);
    this.user.set(res.data.user);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data));
  }
}
