import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AppSettings, Customer, DashboardSummary, DiningTable, MenuCategory, MenuItem, NotificationItem, NotificationsSummary, Reservation, TrendPoint, WaitlistEntry } from './models';

/** Central HTTP service — every backend call in the app goes through here. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  // Relative base: same origin in production (Spring Boot serves the built Angular
  // app); in local dev, `ng serve` proxies /api to localhost:8080 (see src/proxy.conf.json).
  private base = '/api';

  // Menu categories
  categories(): Observable<MenuCategory[]> { return this.http.get<MenuCategory[]>(`${this.base}/menu-categories`); }
  createCategory(body: Partial<MenuCategory>): Observable<MenuCategory> { return this.http.post<MenuCategory>(`${this.base}/menu-categories`, body); }
  updateCategory(id: number, body: Partial<MenuCategory>): Observable<MenuCategory> { return this.http.put<MenuCategory>(`${this.base}/menu-categories/${id}`, body); }
  deleteCategory(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/menu-categories/${id}`); }

  // Menu items
  menuItems(): Observable<MenuItem[]> { return this.http.get<MenuItem[]>(`${this.base}/menu-items`); }
  createMenuItem(body: Partial<MenuItem>): Observable<MenuItem> { return this.http.post<MenuItem>(`${this.base}/menu-items`, body); }
  updateMenuItem(id: number, body: Partial<MenuItem>): Observable<MenuItem> { return this.http.put<MenuItem>(`${this.base}/menu-items/${id}`, body); }
  deleteMenuItem(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/menu-items/${id}`); }

  // Dining tables
  tables(): Observable<DiningTable[]> { return this.http.get<DiningTable[]>(`${this.base}/dining-tables`); }
  createTable(body: Partial<DiningTable>): Observable<DiningTable> { return this.http.post<DiningTable>(`${this.base}/dining-tables`, body); }
  updateTable(id: number, body: Partial<DiningTable>): Observable<DiningTable> { return this.http.put<DiningTable>(`${this.base}/dining-tables/${id}`, body); }
  deleteTable(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/dining-tables/${id}`); }

  // Customers
  customers(): Observable<Customer[]> { return this.http.get<Customer[]>(`${this.base}/customers`); }
  createCustomer(body: Partial<Customer>): Observable<Customer> { return this.http.post<Customer>(`${this.base}/customers`, body); }
  updateCustomer(id: number, body: Partial<Customer>): Observable<Customer> { return this.http.put<Customer>(`${this.base}/customers/${id}`, body); }
  deleteCustomer(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/customers/${id}`); }

  // Reservations
  reservations(date?: string, status?: string): Observable<Reservation[]> {
    let p = new HttpParams();
    if (date) p = p.set('date', date);
    if (status) p = p.set('status', status);
    return this.http.get<Reservation[]>(`${this.base}/reservations`, { params: p });
  }
  createReservation(body: any): Observable<Reservation> { return this.http.post<Reservation>(`${this.base}/reservations`, body); }
  updateReservation(id: number, body: any): Observable<Reservation> { return this.http.put<Reservation>(`${this.base}/reservations/${id}`, body); }
  deleteReservation(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/reservations/${id}`); }
  setReservationStatus(id: number, status: string): Observable<Reservation> {
    return this.http.put<Reservation>(`${this.base}/reservations/${id}/status`, { status });
  }
  checkIn(id: number): Observable<Reservation> { return this.http.put<Reservation>(`${this.base}/reservations/${id}/check-in`, {}); }
  cancelReservation(id: number): Observable<Reservation> { return this.http.put<Reservation>(`${this.base}/reservations/${id}/cancel`, {}); }

  /** Tables free for a slot — used live in the booking form. */
  availability(date: string, startTime: string, endTime: string, guestCount?: number): Observable<DiningTable[]> {
    let p = new HttpParams().set('date', date).set('startTime', startTime).set('endTime', endTime);
    if (guestCount) p = p.set('guestCount', guestCount);
    return this.http.get<DiningTable[]>(`${this.base}/reservations/availability`, { params: p });
  }

  /** Download the reservations CSV for a date (falls back to all) via a blob link. */
  exportReservationsCsv(date?: string, filename = 'reservations.csv') {
    const p = date ? new HttpParams().set('date', date) : undefined;
    this.http.get(`${this.base}/reservations/export`, { params: p, responseType: 'blob' }).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename; a.click();
        URL.revokeObjectURL(url);
      },
      error: err => console.error('CSV export failed', err),
    });
  }

  // Notifications
  notifications(): Observable<NotificationsSummary> { return this.http.get<NotificationsSummary>(`${this.base}/notifications`); }
  markNotificationRead(id: number): Observable<void> { return this.http.put<void>(`${this.base}/notifications/${id}/read`, {}); }
  markAllNotificationsRead(): Observable<{ updated: number }> { return this.http.post<{ updated: number }>(`${this.base}/notifications/read-all`, {}); }

  // Waitlist
  waitlist(date?: string): Observable<WaitlistEntry[]> {
    const p = date ? new HttpParams().set('date', date) : undefined;
    return this.http.get<WaitlistEntry[]>(`${this.base}/waitlist`, { params: p });
  }
  createWaitlist(body: Partial<WaitlistEntry>): Observable<WaitlistEntry> { return this.http.post<WaitlistEntry>(`${this.base}/waitlist`, body); }
  setWaitlistStatus(id: number, status: string): Observable<WaitlistEntry> { return this.http.put<WaitlistEntry>(`${this.base}/waitlist/${id}/status`, { status }); }
  deleteWaitlist(id: number): Observable<void> { return this.http.delete<void>(`${this.base}/waitlist/${id}`); }

  // Settings (ADMIN writes)
  settings(): Observable<AppSettings> { return this.http.get<AppSettings>(`${this.base}/settings`); }
  updateSettings(body: AppSettings): Observable<AppSettings> { return this.http.put<AppSettings>(`${this.base}/settings`, body); }

  trend(days = 7): Observable<TrendPoint[]> { return this.http.get<TrendPoint[]>(`${this.base}/dashboard/trend`, { params: new HttpParams().set('days', String(days)) }); }

  dashboardSummary(date?: string): Observable<DashboardSummary> {
    const p = date ? new HttpParams().set('date', date) : undefined;
    return this.http.get<DashboardSummary>(`${this.base}/dashboard/summary`, { params: p });
  }

  /** Extract a readable message from Spring error JSON. */
  static errorMessage(err: any): string {
    const e = err?.error;
    if (e?.fieldErrors) {
      const first = Object.entries(e.fieldErrors)[0];
      if (first) return `${first[0]}: ${first[1]}`;
    }
    if (err?.status === 403) return 'Your role cannot do this. Ask an ADMIN (staff can book reservations and manage customers).';
    if (err?.status === 401) return 'Your session has expired. Please sign in again.';
    if (e?.message) return e.message;
    if (err?.status === 0) return 'Cannot reach the backend. Start Spring Boot on port 8080 (see README).';
    return `Request failed (${err?.status ?? 'unknown'}).`;
  }
}
