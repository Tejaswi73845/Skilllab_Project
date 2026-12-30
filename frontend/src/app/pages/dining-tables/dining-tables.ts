import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { FeedbackService } from '../../core/feedback.service';
import { DiningTable, Reservation } from '../../core/models';
import { StatusBadge } from '../../shared/status-badge';
import { fieldError, todayISO } from '../../core/form-helpers';

@Component({
  selector: 'app-dining-tables',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, StatusBadge],
  template: `
    <h1 class="page-title mb-1">Dining tables</h1>
    <p class="page-sub mb-4">Floor plan basics: table number, seating capacity and section. Tables with upcoming reservations cannot be deleted — set them out of service instead.</p>

    <div class="row g-3">
      <section class="col-lg-8">
        <div class="panel panel-pad">
          <div class="toolbar mb-3">
            <div class="search-box"><i class="bi bi-search"></i><input class="form-control" placeholder="Search table or section…" [formControl]="searchCtl" aria-label="Search tables"></div>
            <span class="text-muted">{{ filtered().length }} table{{ filtered().length === 1 ? '' : 's' }}</span>
          </div>
          @if (loading()) { <div class="skel-lines" aria-busy="true"><div class="skel-line w80"></div><div class="skel-line w60"></div></div> }
          @else if (filtered().length === 0) {
            <div class="empty-state"><i class="bi bi-grid-1x2"></i>{{ items().length === 0 ? 'No tables yet — add the first one using the form.' : 'Nothing matches your search.' }}</div>
          } @else {
            <div class="table-responsive"><table class="table mb-0">
              <thead><tr><th>Table</th><th>Section</th><th>Seats</th><th>Status</th><th>Bookings today</th><th class="text-end">Actions</th></tr></thead>
              <tbody>
                @for (t of filtered(); track t.tableId) {
                  <tr>
                    <td class="fw-semibold">{{ t.tableNumber }}</td>
                    <td class="text-muted">{{ t.sectionName }}</td>
                    <td class="num">{{ t.seatingCapacity }}</td>
                    <td><app-status-badge [status]="t.tableStatus" /></td>
                    <td class="num">{{ bookingsToday().get(t.tableId) || 0 }}</td>
                    <td class="text-end text-nowrap">
                      <span class="row-actions">
                        <button type="button" class="action-btn" (click)="edit(t)" title="Edit table" aria-label="Edit table"><i class="bi bi-pencil"></i>Edit</button>
                        <button type="button" class="action-btn danger" (click)="remove(t)" title="Delete table" aria-label="Delete table"><i class="bi bi-trash"></i>Delete</button>
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table></div>
          }
        </div>
      </section>

      <section class="col-lg-4">
        <form class="panel panel-pad form-panel" [formGroup]="form" (ngSubmit)="save()" novalidate>
          <h2 class="h5 mb-3">{{ editingId() ? 'Edit table' : 'Add table' }}</h2>
          <div class="row g-2 mb-3">
            <div class="col-6">
              <label class="form-label" for="tblNum">Table number *</label>
              <input id="tblNum" class="form-control" formControlName="tableNumber" [class.is-invalid]="err('tableNumber')" placeholder="T1">
              @if (err('tableNumber'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            </div>
            <div class="col-6">
              <label class="form-label" for="tblCap">Seats *</label>
              <input id="tblCap" type="number" min="1" max="30" class="form-control" formControlName="seatingCapacity" [class.is-invalid]="err('seatingCapacity')">
              @if (err('seatingCapacity'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            </div>
          </div>
          <div class="row g-2 mb-4">
            <div class="col-6">
              <label class="form-label" for="tblSection">Section</label>
              <input id="tblSection" class="form-control" formControlName="sectionName" placeholder="Main Hall" [class.is-invalid]="err('sectionName')">
              @if (err('sectionName'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            </div>
            <div class="col-6">
              <label class="form-label" for="tblStatus">Status</label>
              <select id="tblStatus" class="form-select" formControlName="tableStatus">
                <option>ACTIVE</option><option>OUT_OF_SERVICE</option>
              </select>
            </div>
          </div>
          <div class="d-flex gap-2">
            <button type="submit" class="btn btn-accent" [disabled]="saving()"><i class="bi bi-check-lg me-1"></i>{{ saving() ? 'Saving…' : editingId() ? 'Save changes' : 'Add table' }}</button>
            @if (editingId()) { <button type="button" class="btn btn-outline-secondary" (click)="reset()">Cancel edit</button> }
          </div>
        </form>
      </section>
    </div>
  `,
})
export class DiningTables implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FeedbackService);
  private builder = inject(FormBuilder);

  items = signal<DiningTable[]>([]);
  filtered = signal<DiningTable[]>([]);
  bookingsToday = signal<Map<number, number>>(new Map());
  loading = signal(true);
  saving = signal(false);
  editingId = signal<number | null>(null);
  searchCtl = this.builder.control('');

  form = this.builder.group({
    tableNumber: ['', [Validators.required, Validators.maxLength(20)]],
    seatingCapacity: [null as number | null, [Validators.required, Validators.min(1), Validators.max(30)]],
    sectionName: ['', Validators.maxLength(60)],
    tableStatus: ['ACTIVE'],
  });

  err(name: string) { return fieldError(this.form, name); }

  ngOnInit() {
    this.searchCtl.valueChanges.subscribe(() => this.applyFilter());
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.tables().subscribe({
      next: list => { this.items.set(list); this.applyFilter(); this.loading.set(false); this.loadTodayCount(); },
      error: err => { this.loading.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }

  private loadTodayCount() {
    this.api.reservations(todayISO()).subscribe({
      next: (list: Reservation[]) => {
        const m = new Map<number, number>();
        list.filter(r => r.status !== 'CANCELLED').forEach(r => m.set(r.tableId, (m.get(r.tableId) ?? 0) + 1));
        this.bookingsToday.set(m);
      },
      error: () => undefined,
    });
  }

  applyFilter() {
    const q = (this.searchCtl.value ?? '').trim().toLowerCase();
    this.filtered.set(q ? this.items().filter(t => t.tableNumber.toLowerCase().includes(q) || (t.sectionName || '').toLowerCase().includes(q)) : this.items());
  }

  edit(t: DiningTable) {
    this.editingId.set(t.tableId);
    this.form.patchValue({ tableNumber: t.tableNumber, seatingCapacity: t.seatingCapacity, sectionName: t.sectionName, tableStatus: t.tableStatus });
    this.form.markAsPristine();
  }

  reset() { this.editingId.set(null); this.form.reset({ tableNumber: '', seatingCapacity: null, sectionName: '', tableStatus: 'ACTIVE' }); }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const body = this.form.getRawValue();
    const id = this.editingId();
    const call = id ? this.api.updateTable(id, body) : this.api.createTable(body);
    call.subscribe({
      next: () => { this.saving.set(false); this.fb.success(id ? 'Table updated.' : 'Table added.'); this.reset(); this.load(); },
      error: err => { this.saving.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }

  async remove(t: DiningTable) {
    if (!await this.fb.confirm('Delete table?', `Table ${t.tableNumber} will be permanently deleted. This is blocked if it has upcoming reservations.`, 'Delete')) return;
    this.api.deleteTable(t.tableId).subscribe({
      next: () => { this.fb.success('Table deleted.'); this.load(); },
      error: err => this.fb.error(ApiService.errorMessage(err)),
    });
  }
}
