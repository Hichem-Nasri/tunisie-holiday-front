import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { AuthResponse, Partner, User } from './models';

const TOKEN_KEY = 'th.token';
const USER_KEY = 'th.user';
const ADMIN_KEY = 'th.admin';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly token = signal<string | null>(this.readToken());
  readonly user = signal<User | null>(this.readUser());
  readonly isLoggedIn = computed(() => !!this.token() && !!this.user());
  readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');
  readonly isPartner = computed(() => this.user()?.role === 'PARTNER');
  readonly impersonating = signal<boolean>(this.readAdmin() !== null);

  login(email: string, password: string): Observable<AuthResponse> {
    return this.api.login(email, password).pipe(tap((res) => this.store(res)));
  }

  registerPartner(payload: Record<string, unknown>): Observable<AuthResponse> {
    return this.api.registerPartner(payload).pipe(tap((res) => this.store(res)));
  }

  refreshMe(): void {
    if (!this.token()) {
      return;
    }
    this.api.me().subscribe({
      next: (user) => this.setUser(user),
      error: () => undefined
    });
  }

  updatePartner(partner: Partner): void {
    const user = this.user();
    if (user) {
      this.setUser({ ...user, partner });
    }
  }

  impersonate(res: AuthResponse): void {
    const token = this.token();
    const user = this.user();
    if (!token || !user || user.role !== 'ADMIN') {
      return;
    }
    try {
      localStorage.setItem(ADMIN_KEY, JSON.stringify({ token, user }));
    } catch {
      return;
    }
    this.impersonating.set(true);
    this.store(res);
  }

  stopImpersonating(): void {
    const admin = this.readAdmin();
    try {
      localStorage.removeItem(ADMIN_KEY);
    } catch {
      return;
    }
    this.impersonating.set(false);
    if (!admin) {
      this.logout();
      return;
    }
    this.store({ token: admin.token, user: admin.user, expiresAt: '' });
    this.router.navigate(['/admin']);
  }

  logout(redirect = true): void {
    this.token.set(null);
    this.user.set(null);
    this.impersonating.set(false);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(ADMIN_KEY);
    } catch {
      return;
    } finally {
      if (redirect) {
        this.router.navigate(['/connexion']);
      }
    }
  }

  homeRoute(): string {
    return this.isAdmin() ? '/admin' : '/partenaire';
  }

  private store(res: AuthResponse): void {
    this.token.set(res.token);
    this.setUser(res.user);
    try {
      localStorage.setItem(TOKEN_KEY, res.token);
    } catch {
      return;
    }
  }

  private setUser(user: User): void {
    this.user.set(user);
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      return;
    }
  }

  private readToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private readAdmin(): { token: string; user: User } | null {
    try {
      const raw = localStorage.getItem(ADMIN_KEY);
      return raw ? (JSON.parse(raw) as { token: string; user: User }) : null;
    } catch {
      return null;
    }
  }

  private readUser(): User | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }
}
