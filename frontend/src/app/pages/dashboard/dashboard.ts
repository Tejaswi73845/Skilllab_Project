import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { FeedbackService } from '../../core/feedback.service';
import { DashboardSummary, DiningTable, Reservation, TrendPoint } from '../../core/models';
import { StatusBadge } from '../../shared/status-badge';
import { todayISO } from '../../core/form-helpers';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, StatusBadge],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
      <div>
        <h1 class="page-title">Today at the restaurant</h1>
        <p class="page-sub">The floor book for the selected day — who is booked, who is seated, and the tables still free.</p>
      </div>
      <div class="d-flex gap-2 align-items-center">
        <input type="date" class="form-control" style="width:170px" [(ngModel)]="date" (change)="load()" aria-label="Dashboard date">
        <a class="btn btn-accent" routerLink="/reservations"><i class="bi bi-plus-lg me-1"></i>New reservation</a>
      </div>
    </div>

    @if (loading()) {
      <div class="skel-lines" aria-busy="true"><div class="skel-line w60"></div><div class="skel-line w80"></div><div class="skel-line w45"></div></div>
    } @else if (summary(); as s) {
      <!-- ledger strip: today's counts as one ruled line, not a card grid -->
      <section class="panel mb-3" aria-label="Today's counts">
        <div class="ledger">
          <div class="ledger-cell">
            <div class="ledger-label">Reservations</div>
            <div class="ledger-value">{{ s.totalReservationsToday }}</div>
            <div class="ledger-note">{{ s.bookedToday }} booked · {{ s.seatedToday }} seated</div>
          </div>
          <div class="ledger-cell">
            <div class="ledger-label">Tables seated now</div>
            <div class="ledger-value">{{ s.occupiedTables }}<span class="ledger-of"> / {{ s.activeTables }}</span></div>
            <div class="ledger-note">{{ s.freeTablesApprox }} free to seat</div>
            <div class="occupancy-track"><div class="occupancy-fill" [style.transform]="'scaleX(' + occupancyPct() + ')'" [style.width]="'100%'"></div></div>
          </div>
          <div class="ledger-cell">
            <div class="ledger-label">Completed</div>
            <div class="ledger-value">{{ s.completedToday }}</div>
            <div class="ledger-note">Parties finished today</div>
          </div>
          <div class="ledger-cell">
            <div class="ledger-label">Cancelled / no-show</div>
            <div class="ledger-value">{{ s.cancelledToday + s.noShowToday }}</div>
            <div class="ledger-note">{{ s.cancelledToday }} cancelled · {{ s.noShowToday }} no-show</div>
          </div>
          <div class="ledger-cell">
            <div class="ledger-label">Out of service</div>
            <div class="ledger-value">{{ s.outOfServiceTables }}</div>
            <div class="ledger-note">of {{ s.totalTables }} tables configured</div>
          </div>
        </div>
      </section>

      <!-- day plan first: the floor at a glance -->
      <section class="panel panel-pad mb-3">
        <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-2">
          <h2 class="h5 mb-0">Day plan — tables × opening hours</h2>
          <span class="text-muted small">{{ s.openTime.slice(0, 5) }}–{{ s.closeTime.slice(0, 5) }} · click a booking for details</span>
        </div>
        @if (tables().length === 0) {
          <div class="empty-state"><i class="bi bi-grid-1x2"></i>Add dining tables to see the day plan.</div>
        } @else {
          <div class="gantt">
            <div class="gantt-hours"><span class="gantt-label">Table</span>
              <div class="d-flex flex-grow-1">@for (h of s.hourly; track h.hour) { <span class="gantt-hour-label">{{ h.hour.slice(0, 5) }}</span> }</div>
            </div>
            @for (t of tables(); track t.tableId; let first = $first) {
              <div class="gantt-row">
                <span class="gantt-label">T{{ t.tableNumber }} <span class="text-muted fw-normal">· {{ t.seatingCapacity }}</span></span>
                <div class="gantt-track">
                  <div class="gantt-gridlines">@for (h of s.hourly; track h.hour) { <span></span> }</div>
                  @for (r of forTable(t.tableId); track r.reservationId) {
                    <button type="button" class="gantt-block g-{{ r.status }}" [style.left]="ganttLeft(r) + '%'" [style.width]="ganttWidth(r) + '%'"
                            (click)="selected.set(r)" [title]="r.customerName + ' · ' + r.startTime.slice(0,5) + '–' + r.endTime.slice(0,5)">{{ r.customerName }}</button>
                  }
                  @if (nowPct() !== null) { <span class="gantt-now" [class.show-label]="first" [style.left]="nowPct() + '%'" aria-hidden="true"></span> }
                </div>
              </div>
            }
          </div>
        }
        @if (selected(); as r) {
          <div class="gantt-detail">
            <strong>{{ r.customerName }}</strong> · Table {{ r.tableNumber }} · {{ r.guestCount }} guest{{ r.guestCount === 1 ? '' : 's' }} ·
            {{ r.startTime.slice(0, 5) }}–{{ r.endTime.slice(0, 5) }} · <code>{{ r.reservationCode }}</code>
            @if (r.specialRequest) { <span class="text-muted">· {{ r.specialRequest }}</span> }
            <app-status-badge [status]="r.status" />
          </div>
        }
      </section>

      <div class="row g-3 mb-3">
        <section class="col-lg-7">
          <div class="panel panel-pad h-100">
            <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-2">
              <h2 class="h5 mb-0">Timeline</h2>
              <a routerLink="/reservations">Open reservations</a>
            </div>
            @if (todayList().length === 0) {
              <div class="empty-state"><i class="bi bi-calendar2-x"></i>No reservations for this date yet.<br>Create one from the Reservations page.</div>
            } @else {
              @for (r of todayList(); track r.reservationId) {
                <div class="timeline-row">
                  <span class="time-chip">{{ r.startTime.slice(0, 5) }}–{{ r.endTime.slice(0, 5) }}</span>
                  <span class="flex-grow-1"><strong>{{ r.customerName }}</strong> · Table {{ r.tableNumber }} · {{ r.guestCount }} guest{{ r.guestCount === 1 ? '' : 's' }}</span>
                  <app-status-badge [status]="r.status" />
                </div>
              }
            }
          </div>
        </section>

        <section class="col-lg-5">
          <div class="panel panel-pad h-100">
            <h2 class="h5 mb-3">Table status</h2>
            @if (tables().length === 0) {
              <div class="empty-state"><i class="bi bi-grid-1x2"></i>No tables configured yet.</div>
            } @else {
              @for (t of tables(); track t.tableId) {
                <div class="timeline-row">
                  <span class="fw-bold" style="min-width:52px">Table {{ t.tableNumber }}</span>
                  <span class="flex-grow-1 text-muted">{{ t.sectionName }} · seats {{ t.seatingCapacity }}</span>
                  <app-status-badge [status]="occupiedNow.has(t.tableId) ? 'SEATED' : t.tableStatus" />
                </div>
              }
            }
          </div>
        </section>
      </div>

      <div class="row g-3">
        <section class="col-lg-6">
          <div class="panel panel-pad h-100">
            <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center">
              <h2 class="h5 mb-0">Bookings by hour</h2>
              <span class="text-muted small">Booked &amp; seated parties overlapping each hour</span>
            </div>
            @if (hourlyMax() === 0) {
              <div class="empty-state py-4"><i class="bi bi-bar-chart"></i>No bookings overlap opening hours on this date yet.</div>
            } @else {
              <div class="hour-chart" role="img" aria-label="Bar chart of bookings per hour">
                @for (h of s.hourly; track h.hour) {
                  <div class="hour-col">
                    <span class="hour-count">{{ h.count || '' }}</span>
                    <div class="hour-bar-track"><div class="hour-bar-fill" [class.is-zero]="h.count === 0" [style.transform]="'scaleY(' + barScale(h.count) + ')'"></div></div>
                    <span class="hour-label">{{ h.hour.slice(0, 5) }}</span>
                  </div>
                }
              </div>
            }
          </div>
        </section>

        <section class="col-lg-6">
          <div class="panel panel-pad h-100">
            <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center">
              <h2 class="h5 mb-0">Last 7 days</h2>
              <span class="text-muted small">Confirmed per day · {{ trendNoShow() }} no-shows this week</span>
            </div>
            @if (trendMax() === 0) {
              <div class="empty-state py-4"><i class="bi bi-graph-up"></i>No reservations in the last 7 days yet — the chart fills in as bookings come in.</div>
            } @else {
              <div class="hour-chart" role="img" aria-label="Bar chart of reservations per day for the last 7 days">
                @for (p of trend(); track p.date) {
                  <div class="hour-col">
                    <span class="hour-count">{{ p.total || '' }}</span>
                    <div class="hour-bar-track"><div class="hour-bar-fill alt" [class.is-zero]="p.total === 0" [style.transform]="'scaleY(' + trendScale(p.total) + ')'"></div></div>
                    <span class="hour-label">{{ p.date.slice(5) }}</span>
                  </div>
                }
              </div>
            }
          </div>
        </section>
      </div>
    } @else {
      <div class="panel panel-pad">
        <div class="empty-state"><i class="bi bi-cloud-slash"></i>Dashboard data unavailable. Check that the Spring Boot backend is running on port 8080, then reload.</div>
      </div>
    }
  `,
})
export class Dashboard implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FeedbackService);
  date = todayISO();
  loading = signal(true);
  summary = signal<DashboardSummary | null>(null);
  todayList = signal<Reservation[]>([]);
  trend = signal<TrendPoint[]>([]);
  tables = signal<DiningTable[]>([]);
  occupiedNow = new Set<number>();
  selected = signal<Reservation | null>(null);
  nowMins = signal<number | null>(null);

  hourlyMax = computed(() => Math.max(0, ...(this.summary()?.hourly.map(h => h.count) ?? [0])));
  trendMax = computed(() => Math.max(0, ...this.trend().map(p => p.total)));
  trendNoShow = computed(() => this.trend().reduce((a, p) => a + p.noShow, 0));

  /** Position of "now" on the day-plan axis — only when viewing today, inside opening hours. */
  nowPct = computed<number | null>(() => {
    const s = this.summary(); const now = this.nowMins();
    if (!s || now === null || this.date !== todayISO()) return null;
    const open = this.mins(s.openTime); const close = this.mins(s.closeTime);
    if (now < open || now > close) return null;
    return ((now - open) / (close - open)) * 100;
  });

  trendScale(total: number): number {
    const max = this.trendMax();
    return max > 0 ? total / max : 0;
  }

  ngOnInit() {
    const n = new Date();
    this.nowMins.set(n.getHours() * 60 + n.getMinutes());
    this.load();
  }

  load() {
    this.loading.set(true);
    this.selected.set(null);
    this.api.dashboardSummary(this.date).subscribe({
      next: s => {
        this.summary.set(s);
        this.api.reservations(this.date).subscribe({
          next: list => {
            this.todayList.set(list);
            this.occupiedNow = new Set(list.filter(r => r.status === 'SEATED').map(r => r.tableId));
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
        this.api.tables().subscribe({ next: t => this.tables.set(t), error: () => this.fb.error('Could not load tables') });
        this.api.trend(7).subscribe({ next: t => this.trend.set(t), error: () => this.trend.set([]) });
      },
      error: err => { this.loading.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }

  occupancyPct(): number {
    const s = this.summary();
    return s && s.activeTables > 0 ? Math.min(1, s.occupiedTables / s.activeTables) : 0;
  }

  barScale(count: number): number {
    const max = this.hourlyMax();
    return max > 0 ? count / max : 0;
  }

  forTable(tableId: number): Reservation[] {
    return this.todayList().filter(r => r.tableId === tableId);
  }

  private mins(t: string): number { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); }

  ganttLeft(r: Reservation): number {
    const s = this.summary(); if (!s) return 0;
    const day = this.mins(s.closeTime) - this.mins(s.openTime);
    return Math.max(0, ((this.mins(r.startTime) - this.mins(s.openTime)) / day) * 100);
  }

  ganttWidth(r: Reservation): number {
    const s = this.summary(); if (!s) return 0;
    const day = this.mins(s.closeTime) - this.mins(s.openTime);
    return Math.max(4, ((this.mins(r.endTime) - this.mins(r.startTime)) / day) * 100);
  }
}
