import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { FeedbackService } from '../../core/feedback.service';
import { DashboardSummary, DiningTable, Reservation } from '../../core/models';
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
        <p class="page-sub">Reservations, table occupancy and seating status for the selected day — straight from the backend.</p>
      </div>
      <div class="d-flex gap-2 align-items-center">
        <input type="date" class="form-control" style="width:170px" [(ngModel)]="date" (change)="load()" aria-label="Dashboard date">
        <a class="btn btn-accent" routerLink="/reservations"><i class="bi bi-plus-lg me-1"></i>New reservation</a>
      </div>
    </div>

    @if (loading()) {
      <p class="skeleton"><i class="bi bi-hourglass-split me-2"></i>Loading dashboard…</p>
    } @else if (summary(); as s) {
      <div class="stat-row mb-4">
        <div class="stat"><div class="stat-label">Reservations today</div><div class="stat-value">{{ s.totalReservationsToday }}</div><div class="stat-note">{{ s.bookedToday }} booked · {{ s.seatedToday }} seated</div></div>
        <div class="stat"><div class="stat-label">Tables occupied</div><div class="stat-value">{{ s.occupiedTables }}<span class="fs-6 text-muted"> / {{ s.activeTables }}</span></div><div class="stat-note">{{ s.freeTablesApprox }} configured tables free now</div></div>
        <div class="stat"><div class="stat-label">Completed</div><div class="stat-value">{{ s.completedToday }}</div><div class="stat-note">Parties finished today</div></div>
        <div class="stat"><div class="stat-label">Cancelled / no-show</div><div class="stat-value">{{ s.cancelledToday + s.noShowToday }}</div><div class="stat-note">{{ s.cancelledToday }} cancelled · {{ s.noShowToday }} no-show</div></div>
        <div class="stat"><div class="stat-label">Out of service</div><div class="stat-value">{{ s.outOfServiceTables }}</div><div class="stat-note">of {{ s.totalTables }} tables configured</div></div>
      </div>

      <div class="row g-3">
        <section class="col-lg-7">
          <div class="panel panel-pad h-100">
            <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-2">
              <h2 class="h5 mb-0">Today's reservation timeline</h2>
              <a routerLink="/reservations">Open reservations →</a>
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
            <h2 class="h5 mb-3">Table status overview</h2>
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
  tables = signal<DiningTable[]>([]);
  occupiedNow = new Set<number>();

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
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
      },
      error: err => { this.loading.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }
}
