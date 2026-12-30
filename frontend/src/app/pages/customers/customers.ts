import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { FeedbackService } from '../../core/feedback.service';
import { Customer } from '../../core/models';
import { fieldError } from '../../core/form-helpers';

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h1 class="page-title mb-1">Customers</h1>
    <p class="page-sub mb-4">Guest profiles used when making reservations. A customer with upcoming reservations cannot be deleted.</p>

    <div class="row g-3">
      <section class="col-lg-8">
        <div class="panel panel-pad">
          <div class="toolbar mb-3">
            <div class="search-box"><i class="bi bi-search"></i><input class="form-control" placeholder="Search name, phone or email…" [formControl]="searchCtl" aria-label="Search customers"></div>
            <span class="text-muted">{{ filtered().length }} customer{{ filtered().length === 1 ? '' : 's' }}</span>
          </div>
          @if (loading()) { <div class="skel-lines" aria-busy="true"><div class="skel-line w80"></div><div class="skel-line w60"></div></div> }
          @else if (filtered().length === 0) {
            <div class="empty-state"><i class="bi bi-people"></i>{{ items().length === 0 ? 'No customers yet — register the first guest using the form.' : 'Nothing matches your search.' }}</div>
          } @else {
            <div class="table-responsive"><table class="table mb-0">
              <thead><tr><th>Customer</th><th>Phone</th><th>Email</th><th>Notes</th><th class="text-end">Actions</th></tr></thead>
              <tbody>
                @for (c of filtered(); track c.customerId) {
                  <tr>
                    <td class="fw-semibold">{{ c.customerName }}</td>
                    <td class="num">{{ c.phone }}</td>
                    <td class="text-muted">{{ c.email || '—' }}</td>
                    <td class="text-muted">{{ c.notes || '—' }}</td>
                    <td class="text-end text-nowrap">
                      <span class="row-actions">
                        <button type="button" class="action-btn" (click)="edit(c)" title="Edit customer" aria-label="Edit customer"><i class="bi bi-pencil"></i>Edit</button>
                        <button type="button" class="action-btn danger" (click)="remove(c)" title="Delete customer" aria-label="Delete customer"><i class="bi bi-trash"></i>Delete</button>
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
          <h2 class="h5 mb-3">{{ editingId() ? 'Edit customer' : 'Register customer' }}</h2>
          <div class="mb-3">
            <label class="form-label" for="custName">Full name *</label>
            <input id="custName" class="form-control" formControlName="customerName" [class.is-invalid]="err('customerName')" placeholder="e.g. Aarav Sharma">
            @if (err('customerName'); as m) { <div class="invalid-feedback">{{ m }}</div> }
          </div>
          <div class="row g-2 mb-3">
            <div class="col-6">
              <label class="form-label" for="custPhone">Phone *</label>
              <input id="custPhone" class="form-control" formControlName="phone" [class.is-invalid]="err('phone')" placeholder="9876543210">
              @if (err('phone'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            </div>
            <div class="col-6">
              <label class="form-label" for="custEmail">Email</label>
              <input id="custEmail" type="email" class="form-control" formControlName="email" [class.is-invalid]="err('email')" placeholder="guest@example.com">
              @if (err('email'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            </div>
          </div>
          <div class="mb-4">
            <label class="form-label" for="custNotes">Notes</label>
            <textarea id="custNotes" class="form-control" rows="3" formControlName="notes" placeholder="Preferences, allergies, occasions…"></textarea>
          </div>
          <div class="d-flex gap-2">
            <button type="submit" class="btn btn-accent" [disabled]="saving()"><i class="bi bi-check-lg me-1"></i>{{ saving() ? 'Saving…' : editingId() ? 'Save changes' : 'Register customer' }}</button>
            @if (editingId()) { <button type="button" class="btn btn-outline-secondary" (click)="reset()">Cancel edit</button> }
          </div>
        </form>
      </section>
    </div>
  `,
})
export class Customers implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FeedbackService);
  private builder = inject(FormBuilder);

  items = signal<Customer[]>([]);
  filtered = signal<Customer[]>([]);
  loading = signal(true);
  saving = signal(false);
  editingId = signal<number | null>(null);
  searchCtl = this.builder.control('');

  form = this.builder.group({
    customerName: ['', [Validators.required, Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.pattern(/^[+]?[0-9\s\-()]{7,20}$/)]],
    email: ['', [Validators.email, Validators.maxLength(120)]],
    notes: ['', Validators.maxLength(500)],
  });

  err(name: string) { return fieldError(this.form, name); }

  ngOnInit() {
    this.searchCtl.valueChanges.subscribe(() => this.applyFilter());
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.customers().subscribe({
      next: list => { this.items.set(list); this.applyFilter(); this.loading.set(false); },
      error: err => { this.loading.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }

  applyFilter() {
    const q = (this.searchCtl.value ?? '').trim().toLowerCase();
    this.filtered.set(q ? this.items().filter(c =>
      c.customerName.toLowerCase().includes(q) || c.phone.includes(q) || (c.email || '').toLowerCase().includes(q)) : this.items());
  }

  edit(c: Customer) {
    this.editingId.set(c.customerId);
    this.form.patchValue({ customerName: c.customerName, phone: c.phone, email: c.email ?? '', notes: c.notes ?? '' });
    this.form.markAsPristine();
  }

  reset() { this.editingId.set(null); this.form.reset({ customerName: '', phone: '', email: '', notes: '' }); }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const body = this.form.getRawValue();
    const id = this.editingId();
    const call = id ? this.api.updateCustomer(id, body) : this.api.createCustomer(body);
    call.subscribe({
      next: () => { this.saving.set(false); this.fb.success(id ? 'Customer updated.' : 'Customer registered.'); this.reset(); this.load(); },
      error: err => { this.saving.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }

  async remove(c: Customer) {
    if (!await this.fb.confirm('Delete customer?', `"${c.customerName}" will be permanently deleted. This is blocked while they have upcoming reservations.`, 'Delete')) return;
    this.api.deleteCustomer(c.customerId).subscribe({
      next: () => { this.fb.success('Customer deleted.'); this.load(); },
      error: err => this.fb.error(ApiService.errorMessage(err)),
    });
  }
}
