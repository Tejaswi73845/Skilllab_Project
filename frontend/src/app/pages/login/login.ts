import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="login-wrap">
      <aside class="login-side">
        <div class="brand" style="border:0;margin:0;padding:0">
          <span class="brand-mark"><i class="bi bi-cup-hot"></i></span>
          <span><div class="brand-name">La Table</div><div class="brand-sub" style="color:#cbbca6">Reception desk</div></span>
        </div>
        <h2>Every table, booked.</h2>
        <p>Reservations, menu and floor operations for the front desk — in one calm, professional console.</p>
        <ul class="login-points">
          <li><i class="bi bi-calendar-check"></i><span>Live availability with overlap and capacity checks</span></li>
          <li><i class="bi bi-grid-1x2"></i><span>Day-plan timeline across opening hours</span></li>
          <li><i class="bi bi-bell"></i><span>Instant staff notifications for every booking change</span></li>
        </ul>
        <div class="demo-creds">
          <div class="fw-semibold mb-1"><i class="bi bi-info-circle me-1"></i>Demo accounts (seeded)</div>
          <div>Manager: <code>admin</code> / <code>admin123</code> — full access</div>
          <div>Front desk: <code>staff</code> / <code>staff123</code> — reservations &amp; customers</div>
        </div>
      </aside>

      <div class="login-form-side">
        <form class="panel login-card" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="login-brand">Welcome back</div>
          <p class="login-sub">Staff sign-in only. Customers do not log in here — staff book on their behalf.</p>

          @if (error()) { <div class="alert alert-danger py-2 px-3 small" role="alert">{{ error() }}</div> }

          <div class="mb-3">
            <label class="form-label" for="loginUser">Username</label>
            <input id="loginUser" class="form-control" formControlName="username" autocomplete="username" placeholder="admin">
          </div>
          <div class="mb-4">
            <label class="form-label" for="loginPass">Password</label>
            <input id="loginPass" type="password" class="form-control" formControlName="password" autocomplete="current-password" placeholder="••••••••">
          </div>
          <button type="submit" class="btn btn-accent w-100" [disabled]="busy() || form.invalid">
            <i class="bi bi-box-arrow-in-right me-1"></i>{{ busy() ? 'Signing in…' : 'Sign in' }}
          </button>
        </form>
      </div>
    </div>
  `,
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  private builder = inject(FormBuilder);

  busy = signal(false);
  error = signal('');
  form = this.builder.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.busy.set(true); this.error.set('');
    const { username, password } = this.form.getRawValue();
    this.auth.login(username ?? '', password ?? '').subscribe({
      next: () => { this.busy.set(false); this.router.navigateByUrl('/dashboard'); },
      error: err => { this.busy.set(false); this.error.set(err?.status === 401 ? 'Invalid username or password. Try the demo accounts.' : ApiService.errorMessage(err)); },
    });
  }
}
