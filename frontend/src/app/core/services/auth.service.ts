import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';

import type { User } from '../../shared/models/user.model';

const TOKEN_KEY = 'fk_auth_token';
const USER_KEY = 'fk_auth_user';

interface LoginApiResponse {
  data: { token: string; user: User };
}

/**
 * AuthService
 *
 * Singleton service that owns all authentication state and backend communication.
 * Requirements: 2.7, 2.10, 2.11, 2.12
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly currentUser$ = signal<User | null>(this.restoreUserFromStorage());

  login(identifier: string, password?: string): Observable<void> {
    const body = password
      ? { email: identifier, password }
      : { email: identifier };
    return this.http
      .post<LoginApiResponse>('/api/v1/auth/login', body)
      .pipe(
        tap((response) => {
          const { token, user } = response.data;
          localStorage.setItem(TOKEN_KEY, token);
          localStorage.setItem(USER_KEY, JSON.stringify(user));
          this.currentUser$.set(user);
        }),
        map((): void => undefined),
      );
  }

  signup(email: string, displayName: string, password: string): Observable<void> {
    return this.http
      .post<unknown>('/api/v1/auth/register', { email, displayName, password })
      .pipe(map((): void => undefined));
  }

  logout(): Observable<void> {
    return this.http.post<unknown>('/api/v1/auth/logout', {}).pipe(
      tap(() => { this.clearStorage(); this.currentUser$.set(null); }),
      map((): void => undefined),
    );
  }

  hasToken(): boolean {
    return !!localStorage.getItem(TOKEN_KEY);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  clearSession(): void {
    this.clearStorage();
    this.currentUser$.set(null);
  }

  private restoreUserFromStorage(): User | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }

  private clearStorage(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}
