import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { FeedbackService } from '../../core/feedback.service';
import { Customer, DiningTable, Reservation, WaitlistEntry } from '../../core/models';
import { AuthService } from '../../core/auth.service';
import { ActivatedRoute } from '@angular/router';
import { StatusBadge } from '../../shared/status-badge';
import { fieldError, todayISO } from '../../core/form-helpers';

@Component({
  selector: 'app-reservations',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, StatusBadge],
  template: `
    <h1 class="page-title mb-1">Reservations</h1>
    <p class="page-sub mb-4">Book, check in and cancel table reservations. The backend rejects overlapping bookings for the same table and parties larger than the table's capacity — try it with the availability checker below.</p>

    <div class="row g-3">
      <section class="col-lg-8">
        <div class="panel panel-pad">
          <div class="toolbar mb-3">
            <input type="date" class="form-control" style="width:165px" [formControl]="dateCtl" aria-label="Reservation date">
            <select class="form-select" style="width:165px" [formControl]="statusCtl" aria-label="Filter by status">
              <option value="">All statuses</option>
              <option>BOOKED</option><option>SEATED</option><option>COMPLETED</option><option>CANCELLED</option><option>NO_SHOW</option>
            </select>
            <div class="search-box"><i class="bi bi-search"></i><input class="form-control" placeholder="Search guest, table or code…" [formControl]="searchCtl" aria-label="Search reservations"></div>
            <button type="button" class="btn btn-outline-secondary text-nowrap" (click)="exportCsv()" title="Download this date as CSV"><i class="bi bi-download me-1"></i>CSV</button>
          </div>

          @if (loading()) { <div class="skel-lines" aria-busy="true"><div class="skel-line w80"></div><div class="skel-line w60"></div><div class="skel-line w80"></div></div> }
          @else if (filtered().length === 0) {
            <div class="empty-state"><i class="bi bi-calendar2-x"></i>No reservations match. Pick another date, or create a booking with the form.</div>
          } @else {
            <div class="table-responsive"><table class="table mb-0">
              <thead><tr><th>Time</th><th>Guest</th><th>Table</th><th>Guests</th><th>Status</th><th class="text-end">Actions</th></tr></thead>
              <tbody>
                @for (r of filtered(); track r.reservationId) {
                  <tr>
                    <td class="num text-nowrap">{{ r.startTime.slice(0, 5) }}–{{ r.endTime.slice(0, 5) }}</td>
                    <td style="min-width:118px"><span class="fw-semibold">{{ r.customerName }}</span><br><span class="text-muted small">{{ r.reservationCode }}</span></td>
                    <td class="text-nowrap fw-semibold">{{ r.tableNumber }}</td>
                    <td class="num">{{ r.guestCount }}</td>
                    <td><app-status-badge [status]="r.status" /></td>
                    <td class="text-end" style="min-width:202px">
                      <span class="row-actions wrap">
                        <button type="button" class="action-btn" (click)="toggleDetail(r.reservationId)" title="Reservation details" aria-label="Reservation details"><i class="bi bi-eye"></i></button>
                        <button type="button" class="action-btn" (click)="printSlip(r)" title="Print reservation slip" aria-label="Print reservation slip"><i class="bi bi-printer"></i></button>
                        @if (r.status === 'BOOKED') {
                          <button type="button" class="btn btn-sm btn-accent" (click)="checkIn(r)"><i class="bi bi-person-check"></i>Check in</button>
                        }
                        @if (r.status === 'SEATED') {
                          <button type="button" class="action-btn" (click)="setStatus(r, 'COMPLETED')" title="Mark completed" aria-label="Mark completed"><i class="bi bi-check-lg"></i>Complete</button>
                        }
                        @if (r.status === 'BOOKED' || r.status === 'SEATED') {
                          <button type="button" class="action-btn" (click)="cancel(r)">Cancel</button>
                        }
                        @if (r.status !== 'CANCELLED') {
                          <button type="button" class="action-btn" (click)="edit(r)" title="Edit reservation" aria-label="Edit reservation"><i class="bi bi-pencil"></i></button>
                        }
                        <button type="button" class="action-btn danger" (click)="remove(r)" title="Delete reservation" aria-label="Delete reservation"><i class="bi bi-trash"></i></button>
                      </span>
                    </td>
                  </tr>
                  @if (expandedId() === r.reservationId) {
                    <tr><td colspan="6" class="bg-light">
                      <strong>{{ r.reservationCode }}</strong> · {{ r.reservationDate }} · {{ r.customerName }} ({{ r.customerPhone }}) ·
                      Table {{ r.tableNumber }} · {{ r.guestCount }} guest{{ r.guestCount === 1 ? '' : 's' }}<br>
                      <span class="text-muted">Special request: {{ r.specialRequest || '—' }}@if (r.createdAt) { · Booked {{ r.createdAt.slice(0, 16).replace('T', ' ') }}@if (r.updatedAt && r.updatedAt !== r.createdAt) { · Updated {{ r.updatedAt.slice(0, 16).replace('T', ' ') }} } }</span>
                    </td></tr>
                  }
                }
              </tbody>
            </table></div>
          }
        </div>
      </section>

      <section class="col-lg-4">
        <form class="panel panel-pad form-panel" [formGroup]="form" (ngSubmit)="save()" novalidate>
          <h2 class="h5 mb-1">{{ editingId() ? 'Edit reservation' : 'New reservation' }}</h2>
          <p class="text-muted small mb-3">Availability is checked live for the date, time and party size you enter.</p>

          <div class="mb-3">
            <label class="form-label" for="resCustomer">Customer *</label>
            <div class="d-flex gap-2">
              <select id="resCustomer" class="form-select flex-grow-1" formControlName="customerId" [class.is-invalid]="err('customerId')">
                <option [ngValue]="null">Choose a customer…</option>
                @for (c of customers(); track c.customerId) { <option [ngValue]="c.customerId">{{ c.customerName }} — {{ c.phone }}</option> }
              </select>
              <button type="button" class="btn btn-outline-secondary text-nowrap" (click)="showNewCustomer.set(!showNewCustomer())"><i class="bi bi-person-plus"></i> New</button>
            </div>
            @if (err('customerId'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            @if (customers().length === 0) { <div class="form-text">No customers yet — use “New” to register one inline.</div> }
          </div>

          @if (showNewCustomer()) {
            <div class="border rounded p-3 mb-3 bg-light">
              <div class="fw-semibold mb-2">Register guest</div>
              <div class="mb-2"><input class="form-control" placeholder="Full name *" [formControl]="ncName"></div>
              <div class="row g-2 mb-2">
                <div class="col-6"><input class="form-control" placeholder="Phone *" [formControl]="ncPhone"></div>
                <div class="col-6"><input class="form-control" placeholder="Email" [formControl]="ncEmail"></div>
              </div>
              <div class="d-flex gap-2">
                <button type="button" class="btn btn-sm btn-accent" (click)="registerCustomer()" [disabled]="registering()">{{ registering() ? 'Registering…' : 'Register & select' }}</button>
                <button type="button" class="btn btn-sm btn-outline-secondary" (click)="showNewCustomer.set(false)">Close</button>
              </div>
            </div>
          }

          <div class="row g-2 mb-3">
            <div class="col-12 col-sm-4">
              <label class="form-label" for="resDate">Date *</label>
              <input id="resDate" type="date" class="form-control" formControlName="reservationDate" [class.is-invalid]="err('reservationDate')">
              @if (err('reservationDate'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            </div>
            <div class="col-6 col-sm-4">
              <label class="form-label" for="resStart">Start *</label>
              <input id="resStart" type="time" class="form-control" formControlName="startTime" [class.is-invalid]="err('startTime')">
              @if (err('startTime'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            </div>
            <div class="col-6 col-sm-4">
              <label class="form-label" for="resEnd">End *</label>
              <input id="resEnd" type="time" class="form-control" formControlName="endTime" [class.is-invalid]="err('endTime')">
              @if (err('endTime'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            </div>
          </div>

          <div class="row g-2 mb-3">
            <div class="col-4">
              <label class="form-label" for="resGuests">Guests *</label>
              <input id="resGuests" type="number" min="1" class="form-control" formControlName="guestCount" [class.is-invalid]="err('guestCount')">
              @if (err('guestCount'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            </div>
            <div class="col-8">
              <label class="form-label" for="resTable">Table *</label>
              <select id="resTable" class="form-select" formControlName="tableId" [class.is-invalid]="err('tableId')">
                <option [ngValue]="null">Choose a table…</option>
                @for (t of tables(); track t.tableId) {
                  <option [ngValue]="t.tableId" [disabled]="t.tableStatus !== 'ACTIVE'">
                    Table {{ t.tableNumber }} — seats {{ t.seatingCapacity }} ({{ t.sectionName }}){{ t.tableStatus !== 'ACTIVE' ? ' · out of service' : '' }}
                  </option>
                }
              </select>
              @if (err('tableId'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            </div>
          </div>

          @if (availabilityNote()) {
            <div class="alert py-2 px-3 small" [class.alert-warning]="availableTables().length === 0" [class.alert-success]="availableTables().length > 0" role="status">
              {{ availabilityNote() }}
              @if (availableTables().length > 0) {
                <div class="mt-1">Free (smallest fitting first): @for (t of availableTables(); track t.tableId; let first = $first) {
                  <button type="button" class="btn btn-sm btn-outline-success me-1 mb-1" (click)="form.patchValue({ tableId: t.tableId })">Table {{ t.tableNumber }} ({{ t.seatingCapacity }})@if (first) { <span class="best-fit-tag">Best fit</span> }</button>
                }</div>
              }
            </div>
          }

          <div class="mb-3">
            <label class="form-label" for="resReq">Special request</label>
            <textarea id="resReq" class="form-control" rows="2" formControlName="specialRequest" placeholder="Anniversary, window seat, birthday cake…"></textarea>
          </div>
          @if (editingId()) {
            <div class="mb-3">
              <label class="form-label" for="resStatus">Status</label>
              <select id="resStatus" class="form-select" formControlName="status">
                <option>BOOKED</option><option>SEATED</option><option>COMPLETED</option><option>CANCELLED</option><option>NO_SHOW</option>
              </select>
            </div>
          }

          <div class="d-flex gap-2">
            <button type="submit" class="btn btn-accent" [disabled]="saving()"><i class="bi bi-check-lg me-1"></i>{{ saving() ? 'Saving…' : editingId() ? 'Save changes' : 'Book table' }}</button>
            @if (editingId()) { <button type="button" class="btn btn-outline-secondary" (click)="reset()">Cancel edit</button> }
          </div>

          @if (lastBooked(); as r) {
            <div class="confirm-slip mt-3" role="status">
              <div class="d-flex justify-content-between align-items-start gap-2">
                <div>
                  <div class="fw-semibold"><i class="bi bi-check-circle me-1"></i>Booked — {{ r.reservationCode }}</div>
                  <div class="small text-muted">{{ r.customerName }} · Table {{ r.tableNumber }} · {{ r.guestCount }} guest{{ r.guestCount === 1 ? '' : 's' }} · {{ r.reservationDate }} {{ r.startTime.slice(0, 5) }}–{{ r.endTime.slice(0, 5) }}</div>
                </div>
                <span class="d-flex gap-1">
                  <button type="button" class="btn btn-sm btn-outline-secondary text-nowrap" (click)="copyCode(r.reservationCode)"><i class="bi bi-clipboard me-1"></i>Copy code</button>
                  <button type="button" class="btn btn-sm btn-outline-secondary text-nowrap" (click)="printSlip(r)"><i class="bi bi-printer me-1"></i>Print</button>
                </span>
              </div>
            </div>
          }
        </form>
      </section>
    </div>

    <section class="panel panel-pad mt-3">
      <div class="d-flex flex-wrap justify-content-between align-items-center mb-2">
        <h2 class="h5 mb-0"><i class="bi bi-hourglass-split me-2"></i>Waitlist</h2>
        <span class="text-muted small">For {{ waitDate() }} — add guests when a slot is full, seat them when a table frees up.</span>
      </div>
      <form class="toolbar mb-3" (ngSubmit)="addWaitlist()" novalidate>
        <input class="form-control" style="width:170px" placeholder="Guest name *" [(ngModel)]="wlName" name="wlName" required aria-label="Waitlist guest name">
        <input class="form-control" style="width:150px" placeholder="Phone *" [(ngModel)]="wlPhone" name="wlPhone" required aria-label="Waitlist phone">
        <input type="time" class="form-control" style="width:125px" [(ngModel)]="wlTime" name="wlTime" aria-label="Waitlist time">
        <input type="number" min="1" class="form-control" style="width:110px" placeholder="Guests" [(ngModel)]="wlGuests" name="wlGuests" aria-label="Waitlist guests">
        <button type="submit" class="btn btn-accent" [disabled]="wlBusy()"><i class="bi bi-plus-lg me-1"></i>Add to waitlist</button>
      </form>
      @if (waitlist().length === 0) {
        <div class="empty-state py-3"><i class="bi bi-hourglass"></i>Nobody is waiting for {{ waitDate() }}.</div>
      } @else {
        <div class="table-responsive"><table class="table mb-0">
          <thead><tr><th>Guest</th><th>Phone</th><th>Time</th><th>Guests</th><th>Status</th><th class="text-end">Actions</th></tr></thead>
          <tbody>
            @for (w of waitlist(); track w.waitlistId) {
              <tr>
                <td class="fw-semibold">{{ w.customerName }}</td>
                <td class="num">{{ w.phone }}</td>
                <td class="num">{{ w.startTime.slice(0, 5) }}</td>
                <td class="num">{{ w.guestCount }}</td>
                <td><app-status-badge [status]="w.status" /></td>
                <td class="text-end text-nowrap">
                  <span class="row-actions">
                    @if (w.status === 'WAITING') {
                      <button type="button" class="btn btn-sm btn-accent" (click)="setWaitlist(w, 'SEATED')"><i class="bi bi-person-check"></i>Seat</button>
                      <button type="button" class="action-btn" (click)="setWaitlist(w, 'CANCELLED')">Cancel</button>
                    }
                    @if (auth.isAdmin()) { <button type="button" class="action-btn danger" (click)="removeWaitlist(w)" title="Delete waitlist entry" aria-label="Delete waitlist entry"><i class="bi bi-trash"></i></button> }
                  </span>
                </td>
              </tr>
            }
          </tbody>
        </table></div>
      }
    </section>

    @if (printRes(); as r) {
      <div class="print-area">
        <h3>Reservation — {{ r.reservationCode }}</h3>
        <div>Guest: <strong>{{ r.customerName }}</strong> ({{ r.customerPhone }})</div>
        <div>Table: <strong>{{ r.tableNumber }}</strong> · {{ r.guestCount }} guest{{ r.guestCount === 1 ? '' : 's' }}</div>
        <div>When: {{ r.reservationDate }} · {{ r.startTime.slice(0, 5) }}–{{ r.endTime.slice(0, 5) }}</div>
        <div>Status: {{ r.status }}@if (r.specialRequest) { · Request: {{ r.specialRequest }} }</div>
      </div>
    }
  `,
})
export class Reservations implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FeedbackService);
  private builder = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  auth = inject(AuthService);

  items = signal<Reservation[]>([]);
  filtered = signal<Reservation[]>([]);
  customers = signal<Customer[]>([]);
  tables = signal<DiningTable[]>([]);
  availableTables = signal<DiningTable[]>([]);
  availabilityNote = signal('');
  loading = signal(true);
  saving = signal(false);
  registering = signal(false);
  editingId = signal<number | null>(null);
  expandedId = signal<number | null>(null);
  showNewCustomer = signal(false);
  lastBooked = signal<Reservation | null>(null);
  printRes = signal<Reservation | null>(null);
  waitlist = signal<WaitlistEntry[]>([]);
  waitDate = signal(todayISO());
  wlBusy = signal(false);
  wlName = '';
  wlPhone = '';
  wlTime = '19:00';
  wlGuests: number | null = 2;

  dateCtl = this.builder.control(todayISO());
  statusCtl = this.builder.control('');
  searchCtl = this.builder.control('');
  ncName = this.builder.control('', Validators.required);
  ncPhone = this.builder.control('', [Validators.required, Validators.pattern(/^[+]?[0-9\s\-()]{7,20}$/)]);
  ncEmail = this.builder.control('', Validators.email);

  form = this.builder.group({
    customerId: [null as number | null, Validators.required],
    tableId: [null as number | null, Validators.required],
    reservationDate: [todayISO(), Validators.required],
    startTime: ['19:00', Validators.required],
    endTime: ['21:00', Validators.required],
    guestCount: [2, [Validators.required, Validators.min(1)]],
    status: ['BOOKED'],
    specialRequest: [''],
  });

  err(name: string) { return fieldError(this.form, name); }

  ngOnInit() {
    this.route.queryParams.subscribe(q => {
      if (q['q']) this.searchCtl.setValue(String(q['q']));
    });
    this.dateCtl.valueChanges.subscribe(v => { this.waitDate.set(v ?? todayISO()); this.load(); this.loadWaitlist(); });
    this.statusCtl.valueChanges.subscribe(() => this.load());
    this.searchCtl.valueChanges.subscribe(() => this.applyFilter());
    // live availability whenever slot inputs change
    this.form.valueChanges.subscribe(v => {
      if (v.reservationDate && v.startTime && v.endTime) this.checkAvailability(v);
    });
    this.loadLookups();
    this.load();
    this.loadWaitlist();
    this.checkAvailability(this.form.getRawValue());
  }

  loadLookups() {
    this.api.customers().subscribe({ next: c => this.customers.set(c), error: e => this.fb.error(ApiService.errorMessage(e)) });
    this.api.tables().subscribe({ next: t => this.tables.set(t), error: e => this.fb.error(ApiService.errorMessage(e)) });
  }

  load() {
    this.loading.set(true);
    this.api.reservations(this.dateCtl.value ?? undefined, this.statusCtl.value || undefined).subscribe({
      next: list => { this.items.set(list); this.applyFilter(); this.loading.set(false); },
      error: err => { this.loading.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }

  applyFilter() {
    const q = (this.searchCtl.value ?? '').trim().toLowerCase();
    this.filtered.set(q ? this.items().filter(r =>
      r.customerName.toLowerCase().includes(q) || r.tableNumber.toLowerCase().includes(q) ||
      r.reservationCode.toLowerCase().includes(q) || r.customerPhone.includes(q)) : this.items());
  }

  checkAvailability(v: any) {
    this.api.availability(v.reservationDate, v.startTime, v.endTime, v.guestCount ?? undefined).subscribe({
      next: list => {
        this.availableTables.set(list);
        this.availabilityNote.set(list.length
          ? `${list.length} table(s) free for ${v.guestCount ?? '?'} guest(s) at ${String(v.startTime).slice(0, 5)}–${String(v.endTime).slice(0, 5)}.`
          : `No table fits ${v.guestCount ?? ''} guest(s) at ${String(v.startTime).slice(0, 5)}–${String(v.endTime).slice(0, 5)} on ${v.reservationDate}. Try another time or fewer guests.`);
      },
      error: () => { this.availabilityNote.set(''); this.availableTables.set([]); },
    });
  }

  toggleDetail(id: number) { this.expandedId.set(this.expandedId() === id ? null : id); }

  edit(r: Reservation) {
    this.editingId.set(r.reservationId);
    this.form.patchValue({
      customerId: r.customerId, tableId: r.tableId, reservationDate: r.reservationDate,
      startTime: r.startTime.slice(0, 5), endTime: r.endTime.slice(0, 5),
      guestCount: r.guestCount, status: r.status, specialRequest: r.specialRequest ?? '',
    });
    this.form.markAsPristine();
    this.fb.info(`Editing ${r.reservationCode} — overlap with itself is ignored by the backend.`);
  }

  reset() {
    this.editingId.set(null);
    this.form.reset({ customerId: null, tableId: null, reservationDate: this.dateCtl.value ?? todayISO(), startTime: '19:00', endTime: '21:00', guestCount: 2, status: 'BOOKED', specialRequest: '' });
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    if (v.endTime! <= v.startTime!) { this.fb.error('End time must be after start time.'); return; }
    this.saving.set(true);
    const id = this.editingId();
    const body: any = { ...v, status: id ? v.status : 'BOOKED' };
    const call = id ? this.api.updateReservation(id, body) : this.api.createReservation(body);
    call.subscribe({
      next: saved => {
        this.saving.set(false);
        this.lastBooked.set(saved);
        this.fb.success(id ? 'Reservation updated.' : 'Table booked — reservation confirmed.');
        if (!id && v.reservationDate) this.dateCtl.setValue(v.reservationDate);
        this.reset(); this.load();
      },
      error: err => { this.saving.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }

  registerCustomer() {
    if (this.ncName.invalid || this.ncPhone.invalid || this.ncEmail.invalid) {
      this.ncName.markAsTouched(); this.ncPhone.markAsTouched(); this.ncEmail.markAsTouched();
      this.fb.error('Enter a valid name and phone for the new guest.'); return;
    }
    this.registering.set(true);
    this.api.createCustomer({ customerName: this.ncName.value ?? '', phone: this.ncPhone.value ?? '', email: this.ncEmail.value ?? '', notes: '' }).subscribe({
      next: c => {
        this.registering.set(false);
        this.customers.update(list => [...list, c]);
        this.form.patchValue({ customerId: c.customerId });
        this.showNewCustomer.set(false);
        this.ncName.reset(''); this.ncPhone.reset(''); this.ncEmail.reset('');
        this.fb.success(`${c.customerName} registered and selected.`);
      },
      error: err => { this.registering.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }

  checkIn(r: Reservation) {
    this.api.checkIn(r.reservationId).subscribe({
      next: () => { this.fb.success(`${r.customerName} checked in at Table ${r.tableNumber}.`); this.load(); },
      error: err => this.fb.error(ApiService.errorMessage(err)),
    });
  }

  setStatus(r: Reservation, status: string) {
    this.api.setReservationStatus(r.reservationId, status).subscribe({
      next: () => { this.fb.success(`Reservation marked ${status}.`); this.load(); },
      error: err => this.fb.error(ApiService.errorMessage(err)),
    });
  }

  exportCsv() {
    const date = this.dateCtl.value ?? undefined;
    this.api.exportReservationsCsv(date, `reservations-${date ?? 'all'}.csv`);
    this.fb.success('CSV download started.');
  }

  copyCode(code: string) {
    navigator.clipboard?.writeText(code).then(
      () => this.fb.success(`Copied ${code}`),
      () => this.fb.info(code),
    );
  }

  printSlip(r: Reservation) {
    this.printRes.set(r);
    setTimeout(() => window.print(), 60);
  }

  loadWaitlist() {
    this.api.waitlist(this.waitDate()).subscribe({
      next: list => this.waitlist.set(list),
      error: err => this.fb.error(ApiService.errorMessage(err)),
    });
  }

  addWaitlist() {
    if (!this.wlName.trim() || !this.wlPhone.trim()) { this.fb.error('Waitlist needs a guest name and phone.'); return; }
    this.wlBusy.set(true);
    this.api.createWaitlist({
      customerName: this.wlName.trim(), phone: this.wlPhone.trim(),
      reservationDate: this.waitDate(), startTime: this.wlTime || '19:00',
      guestCount: this.wlGuests ?? 2, notes: '',
    }).subscribe({
      next: w => {
        this.wlBusy.set(false);
        this.waitlist.update(list => [...list, w].sort((a, b) => a.startTime.localeCompare(b.startTime)));
        this.wlName = ''; this.wlPhone = '';
        this.fb.success(`${w.customerName} added to the waitlist.`);
      },
      error: err => { this.wlBusy.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }

  setWaitlist(w: WaitlistEntry, status: string) {
    this.api.setWaitlistStatus(w.waitlistId, status).subscribe({
      next: updated => {
        this.waitlist.update(list => list.map(x => x.waitlistId === updated.waitlistId ? updated : x));
        this.fb.success(status === 'SEATED' ? `${updated.customerName} marked seated — assign a table by booking.` : 'Waitlist entry cancelled.');
      },
      error: err => this.fb.error(ApiService.errorMessage(err)),
    });
  }

  async removeWaitlist(w: WaitlistEntry) {
    if (!await this.fb.confirm('Delete waitlist entry?', `"${w.customerName}" will be removed from the waitlist.`, 'Delete')) return;
    this.api.deleteWaitlist(w.waitlistId).subscribe({
      next: () => { this.waitlist.update(list => list.filter(x => x.waitlistId !== w.waitlistId)); this.fb.success('Waitlist entry deleted.'); },
      error: err => this.fb.error(ApiService.errorMessage(err)),
    });
  }

  async cancel(r: Reservation) {
    if (!await this.fb.confirm('Cancel reservation?', `${r.reservationCode} for ${r.customerName} will be cancelled and the table freed for that time slot.`, 'Cancel booking')) return;
    this.api.cancelReservation(r.reservationId).subscribe({
      next: () => { this.fb.success('Reservation cancelled — the table is available again for that slot.'); this.load(); },
      error: err => this.fb.error(ApiService.errorMessage(err)),
    });
  }

  async remove(r: Reservation) {
    if (!await this.fb.confirm('Delete reservation?', `${r.reservationCode} will be permanently deleted. Prefer Cancel if this booking really happened.`, 'Delete')) return;
    this.api.deleteReservation(r.reservationId).subscribe({
      next: () => { this.fb.success('Reservation deleted.'); this.load(); },
      error: err => this.fb.error(ApiService.errorMessage(err)),
    });
  }
}
