import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthRes, AuthUser } from './models';

const TOKEN_KEY = 'lt_token';
const USER_KEY = 'lt_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  user = signal<AuthUser | null>(JSON.parse(localStorage.getItem(USER_KEY) ?? 'null'));
  isAdmin = computed(() => this.user()?.role === 'ADMIN');
  isStaff = computed(() => this.user()?.role === 'STAFF');

  get token(): string | null { return localStorage.getItem(TOKEN_KEY); }
  get loggedIn(): boolean { return !!this.token && !!this.user(); }

  login(username: string, password: string): Observable<AuthRes> {
    return this.http.post<AuthRes>('/api/auth/login', { username, password }).pipe(
      tap(res => this.store(res.token, { username: res.username, displayName: res.displayName, role: res.role })),
    );
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.user.set(null);
  }

  private store(token: string, user: AuthUser) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.user.set(user);
  }

  initials(): string {
    const name = this.user()?.displayName ?? '';
    return name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?';
  }
}
