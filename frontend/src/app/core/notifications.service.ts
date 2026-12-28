import { Injectable, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { NotificationItem } from './models';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private api = inject(ApiService);
  items = signal<NotificationItem[]>([]);
  unread = signal(0);
  private timer: ReturnType<typeof setInterval> | null = null;

  start() {
    this.refresh();
    if (!this.timer) this.timer = setInterval(() => this.refresh(), 30000);
  }

  stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }

  refresh() {
    this.api.notifications().subscribe({
      next: s => { this.items.set(s.items); this.unread.set(s.unread); },
      error: () => { /* bell stays quiet if backend down; interceptor handles 401 */ },
    });
  }

  markRead(id: number) {
    this.api.markNotificationRead(id).subscribe({ next: () => this.refresh(), error: () => this.refresh() });
    this.items.update(list => list.map(n => n.notificationId === id ? { ...n, read: true } : n));
    this.unread.update(n => Math.max(0, n - 1));
  }

  markAll() {
    this.api.markAllNotificationsRead().subscribe({ next: () => this.refresh(), error: () => this.refresh() });
    this.items.update(list => list.map(n => ({ ...n, read: true })));
    this.unread.set(0);
  }
}
