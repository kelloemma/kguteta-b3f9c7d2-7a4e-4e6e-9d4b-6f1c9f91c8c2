import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../services/auth.service';
import { LoginDto } from '@stm/data';
import { catchError, of } from 'rxjs';

@Component({
  standalone: true,
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="mx-auto max-w-md rounded-xl bg-white p-6 shadow">
      <h1 class="mb-4 text-2xl font-semibold text-slate-900">Login</h1>
      <p class="mb-6 text-sm text-slate-600">
        Use the seeded accounts: owner@demo.com, admin@demo.com, viewer@demo.com (password: password).
      </p>
      <form class="space-y-4" [formGroup]="form" (ngSubmit)="submit()">
        <div>
          <label class="block text-sm font-medium text-slate-700">Email</label>
          <input
            class="mt-1 w-full rounded border px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
            type="email"
            formControlName="email"
            placeholder="owner@demo.com"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-slate-700">Password</label>
          <input
            class="mt-1 w-full rounded border px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
            type="password"
            formControlName="password"
            placeholder="password"
          />
        </div>
        <button
          class="w-full rounded bg-slate-900 px-4 py-2 text-white transition hover:bg-slate-800 disabled:opacity-50"
          type="submit"
          [disabled]="form.invalid || loading"
        >
          {{ loading ? 'Signing in...' : 'Login' }}
        </button>
        <p *ngIf="error" class="text-sm text-red-600">{{ error }}</p>
      </form>
    </div>
  `,
})
export class LoginComponent {
  loading = false;
  error = '';

  form!: FormGroup;

  constructor(private readonly fb: FormBuilder, private readonly auth: AuthService) {
    this.form = this.fb.nonNullable.group({
      email: ['owner@demo.com', [Validators.required, Validators.email]],
      password: ['password', [Validators.required]],
    });
  }

  submit() {
    if (this.form.invalid) return;
    this.error = '';
    this.loading = true;
    const payload = this.form.getRawValue() as LoginDto;
    this.auth
      .login(payload)
      .pipe(
        catchError((err) => {
          this.error = err?.error?.message ?? 'Login failed';
          this.loading = false;
          return of(null);
        }),
      )
      .subscribe(() => {
        this.loading = false;
      });
  }
}


