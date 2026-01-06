import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, tap } from 'rxjs';
import { AuthResponse, LoginDto, RoleName } from '@stm/data';

export interface AuthUser {
  id: string;
  email: string;
  role: RoleName;
  organizationId: string;
}

const TOKEN_KEY = 'stm_jwt';
const API_BASE = 'http://localhost:3333/api';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user$ = new BehaviorSubject<AuthUser | null>(this.loadUser());

  constructor(private readonly http: HttpClient, private readonly router: Router) {}

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }

  login(dto: LoginDto) {
    return this.http.post<AuthResponse>(`${API_BASE}/auth/login`, dto).pipe(
      tap((res) => {
        localStorage.setItem(TOKEN_KEY, res.accessToken);
        this.persistUser(res.user);
        void this.router.navigateByUrl('/');
      }),
    );
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('stm_user');
    this.user$.next(null);
    void this.router.navigate(['/login']);
  }

  private loadUser(): AuthUser | null {
    const raw = localStorage.getItem('stm_user');
    if (raw) {
      try {
        return JSON.parse(raw) as AuthUser;
      } catch {
        return null;
      }
    }
    return null;
  }

  persistUser(user: AuthUser) {
    localStorage.setItem('stm_user', JSON.stringify(user));
    this.user$.next(user);
  }
}

export { API_BASE };

