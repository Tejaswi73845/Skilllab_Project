import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { FeedbackService } from './core/feedback.service';
import { AuthService } from './core/auth.service';
import { NotificationsService } from './core/notifications.service';
import { ApiService } from './core/api.service';
import { ThemeService } from './core/theme.service';

interface NavItem { path: string; label: string; icon: string; adminOnly?: boolean }
const GROUPS: { label: string; adminGroup?: boolean; items: NavItem[] }[] = [
  {
    label: 'Operations',
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
      { path: '/reservations', label: 'Reservations', icon: 'bi-calendar-check' },
      { path: '/customers', label: 'Customers', icon: 'bi-people' },
    ],
  },
  {
    label: 'Management',
    adminGroup: true,
    items: [
      { path: '/menu-items', label: 'Menu Items', icon: 'bi-journal-text' },
      { path: '/menu-categories', label: 'Menu Categories', icon: 'bi-tags' },
      { path: '/dining-tables', label: 'Dining Tables', icon: 'bi-grid-1x2' },
      { path: '/settings', label: 'Settings', icon: 'bi-gear' },
    ],
  },
];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule],
  template: `
    @if (!onLogin()) {
      <div class="shell">
        <aside class="sidebar">
          <div class="brand">
            <span class="brand-mark"><i class="bi bi-cup-hot"></i></span>
            <span><div class="brand-name">{{ brandName() }}</div><div class="brand-sub">Reception desk</div></span>
          </div>
          <nav aria-label="Main">
            @for (g of groups(); track g.label) {
              <div class="nav-group-label">{{ g.label }}</div>
              @for (n of g.items; track n.path) {
                <a class="nav-item" [routerLink]="n.path" routerLinkActive="active">
                  <i class="bi {{ n.icon }}" aria-hidden="true"></i>{{ n.label }}
                </a>
              }
            }
          </nav>
          <div class="sidebar-foot"><div class="shell-note">Single location · Spring Boot + MySQL</div></div>
        </aside>

        <div class="content-col">
          <header class="topbar">
            <div class="topbar-search">
              <i class="bi bi-search"></i>
              <input class="form-control" placeholder="Search reservations — guest, table or code, then Enter…" [(ngModel)]="searchText" (keyup.enter)="doSearch()" aria-label="Search reservations">
            </div>
            <div class="topbar-actions">
              <div class="notif-wrap">
                <button type="button" class="icon-btn" (click)="toggleNotif()" aria-label="Notifications" title="Notifications">
                  <i class="bi bi-bell"></i>
                  @if (notif.unread() > 0) { <span class="bell-badge">{{ notif.unread() > 99 ? '99+' : notif.unread() }}</span> }
                </button>
                @if (notifOpen()) {
                  <div class="notif-backdrop" (click)="notifOpen.set(false)"></div>
                  <div class="notif-panel" role="dialog" aria-label="Notifications">
                    <div class="notif-head">
                      <strong>Notifications</strong>
                      @if (notif.unread() > 0) { <button type="button" class="btn btn-sm btn-outline-secondary" (click)="notif.markAll()">Mark all read</button> }
                    </div>
                    <div class="notif-list">
                      @for (n of notif.items(); track n.notificationId) {
                        <button type="button" class="notif-item" [class.unread]="!n.read" (click)="notif.markRead(n.notificationId)">
                          <span class="notif-icon"><i class="bi {{ iconFor(n.type) }}"></i></span>
                          <span>
                            <span class="notif-title">{{ n.title }}</span><br>
                            <span class="notif-msg">{{ n.message }}</span><br>
                            <span class="notif-time">{{ n.createdAt.slice(0, 16).replace('T', ' ') }}</span>
                          </span>
                        </button>
                      } @empty {
                        <div class="notif-empty"><i class="bi bi-bell-slash d-block mb-1" style="font-size:22px"></i>No notifications yet.<br>New, checked-in and cancelled bookings appear here.</div>
                      }
                    </div>
                  </div>
                }
              </div>
              @if (auth.user(); as u) {
                <div class="user-chip">
                  <span class="avatar">{{ auth.initials() }}</span>
                  <span class="user-meta"><strong>{{ u.displayName }}</strong><span>{{ u.role === 'ADMIN' ? 'Manager' : 'Front desk' }}</span></span>
                </div>
                <button type="button" class="icon-btn" (click)="logout()" title="Log out" aria-label="Log out"><i class="bi bi-box-arrow-right"></i></button>
              }
            </div>
          </header>

          <nav class="mobile-bar" aria-label="Main">
            @for (g of groups(); track g.label) {
              @for (n of g.items; track n.path) {
                <a class="nav-item" [routerLink]="n.path" routerLinkActive="active"><i class="bi {{ n.icon }}" aria-hidden="true"></i>{{ n.label }}</a>
              }
            }
          </nav>

          <main class="main"><router-outlet /></main>
        </div>
      </div>
    } @else {
      <router-outlet />
    }

    <!-- toasts -->
    <div class="toast-host" aria-live="polite">
      @for (t of fb.toasts(); track t.id) {
        <div class="toast-box" [class.error]="t.kind === 'error'" [class.success]="t.kind === 'success'">
          <i class="bi {{ t.kind === 'error' ? 'bi-exclamation-circle' : t.kind === 'success' ? 'bi-check-circle' : 'bi-info-circle' }}" aria-hidden="true"></i>
          <span class="flex-grow-1">{{ t.message }}</span>
          <button type="button" class="btn btn-sm text-white p-0 toast-dismiss" (click)="fb.dismiss(t.id)" aria-label="Dismiss">×</button>
        </div>
      }
    </div>

    <!-- confirmation dialog (centered by design — modal exception) -->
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
  auth = inject(AuthService);
  notif = inject(NotificationsService);
  private router = inject(Router);
  private api = inject(ApiService);
  private theme = inject(ThemeService);
  private url = signal(this.router.url);

  brandName = signal('La Table');
  searchText = '';
  notifOpen = signal(false);

  constructor() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(e => {
      const url = (e as NavigationEnd).urlAfterRedirects;
      this.url.set(url);
      if (url.startsWith('/login')) { this.notif.stop(); this.notifOpen.set(false); }
      else if (this.auth.loggedIn) { this.notif.start(); this.loadBrand(); }
    });
    if (this.auth.loggedIn && !this.router.url.startsWith('/login')) { this.notif.start(); this.loadBrand(); }
  }

  private loadBrand() {
    this.api.settings().subscribe({ next: s => { if (s.restaurantName) this.brandName.set(s.restaurantName); this.theme.applyFromSettings(s); }, error: () => {} });
  }

  onLogin = computed(() => this.url().startsWith('/login'));
  groups = computed(() => GROUPS.filter(g => !g.adminGroup || this.auth.isAdmin()));

  iconFor(type: string): string {
    switch (type) {
      case 'CREATED': return 'bi-calendar-plus';
      case 'SEATED': return 'bi-person-check';
      case 'COMPLETED': return 'bi-check-circle';
      case 'CANCELLED': return 'bi-calendar-x';
      case 'NO_SHOW': return 'bi-person-dash';
      case 'DELETED': return 'bi-trash';
      default: return 'bi-pencil-square';
    }
  }

  toggleNotif() {
    this.notifOpen.update(v => !v);
    if (this.notifOpen()) this.notif.refresh();
  }

  doSearch() {
    const q = this.searchText.trim();
    this.router.navigate(['/reservations'], { queryParams: q ? { q } : {} });
  }

  logout() {
    this.notif.stop();
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
