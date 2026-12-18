import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FeedbackService } from './core/feedback.service';

const NAV = [
  { path: '/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
  { path: '/reservations', label: 'Reservations', icon: 'bi-calendar-check' },
  { path: '/menu-items', label: 'Menu Items', icon: 'bi-journal-text' },
  { path: '/menu-categories', label: 'Menu Categories', icon: 'bi-tags' },
  { path: '/dining-tables', label: 'Dining Tables', icon: 'bi-grid-1x2' },
  { path: '/customers', label: 'Customers', icon: 'bi-people' },
];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand">
          <div class="brand-name">La Table</div>
          <div class="brand-sub">Reservations &amp; Menu Operations</div>
        </div>
        <nav aria-label="Main">
          @for (n of nav; track n.path) {
            <a class="nav-item" [routerLink]="n.path" routerLinkActive="active">
              <i class="bi {{ n.icon }}" aria-hidden="true"></i>{{ n.label }}
            </a>
          }
        </nav>
        <div class="sidebar-foot">Reception desk · Single location<br>Data: Spring Boot + MySQL</div>
      </aside>

      <nav class="mobile-bar" aria-label="Main">
        @for (n of nav; track n.path) {
          <a class="nav-item" [routerLink]="n.path" routerLinkActive="active">
            <i class="bi {{ n.icon }}" aria-hidden="true"></i>{{ n.label }}
          </a>
        }
      </nav>

      <main class="main">
        <router-outlet />
      </main>
    </div>

    <!-- toasts -->
    <div class="toast-host" aria-live="polite">
      @for (t of fb.toasts(); track t.id) {
        <div class="toast-box" [class.error]="t.kind === 'error'" [class.success]="t.kind === 'success'">
          <i class="bi {{ t.kind === 'error' ? 'bi-exclamation-circle' : t.kind === 'success' ? 'bi-check-circle' : 'bi-info-circle' }}" aria-hidden="true"></i>
          <span class="flex-grow-1">{{ t.message }}</span>
          <button type="button" class="btn btn-sm text-white p-0" (click)="fb.dismiss(t.id)" aria-label="Dismiss">×</button>
        </div>
      }
    </div>

    <!-- confirmation dialog -->
    @if (fb.confirmReq(); as c) {
      <div class="dialog-backdrop" role="dialog" aria-modal="true" [attr.aria-label]="c.title">
        <div class="dialog-box">
          <h3 class="h5 mb-2">{{ c.title }}</h3>
          <p class="text-muted mb-4">{{ c.message }}</p>
          <div class="d-flex gap-2 justify-content-end">
            <button type="button" class="btn btn-outline-secondary" (click)="fb.answer(false)">Keep</button>
            <button type="button" class="btn btn-accent" (click)="fb.answer(true)">{{ c.confirmLabel }}</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class App {
  fb = inject(FeedbackService);
  nav = NAV;
}
