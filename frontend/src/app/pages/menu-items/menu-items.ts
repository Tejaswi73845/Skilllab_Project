import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { FeedbackService } from '../../core/feedback.service';
import { MenuCategory, MenuItem } from '../../core/models';
import { StatusBadge } from '../../shared/status-badge';
import { fieldError } from '../../core/form-helpers';

@Component({
  selector: 'app-menu-items',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, StatusBadge],
  template: `
    <h1 class="page-title mb-1">Menu items</h1>
    <p class="page-sub mb-4">Dishes and drinks with prices, category and dietary label. Item codes must be unique.</p>

    <div class="row g-3">
      <section class="col-lg-8">
        <div class="panel panel-pad">
          <div class="toolbar mb-3">
            <div class="search-box"><i class="bi bi-search"></i><input class="form-control" placeholder="Search name or code…" [formControl]="searchCtl" aria-label="Search menu items"></div>
            <select class="form-select" style="width:190px" [formControl]="statusCtl" aria-label="Filter by availability">
              <option value="">All statuses</option><option>AVAILABLE</option><option>UNAVAILABLE</option><option>SEASONAL</option>
            </select>
            <span class="text-muted">{{ filtered().length }} item{{ filtered().length === 1 ? '' : 's' }}</span>
          </div>
          @if (loading()) { <div class="skel-lines" aria-busy="true"><div class="skel-line w80"></div><div class="skel-line w60"></div></div> }
          @else if (filtered().length === 0) {
            <div class="empty-state"><i class="bi bi-journal-text"></i>{{ items().length === 0 ? 'No menu items yet — add the first one using the form.' : 'Nothing matches the current search/filter.' }}</div>
          } @else {
            <div class="table-responsive"><table class="table mb-0">
              <thead><tr><th></th><th>Code</th><th>Item</th><th>Category</th><th>Price</th><th>Status</th><th class="text-end">Actions</th></tr></thead>
              <tbody>
                @for (i of filtered(); track i.menuItemId) {
                  <tr>
                    <td>@if (i.imageUrl) { <img class="menu-thumb" [src]="i.imageUrl" [alt]="i.itemName" loading="lazy"> } @else { <span class="menu-initials">{{ initials(i.itemName) }}</span> }</td>
                    <td class="num fw-semibold text-nowrap">{{ i.itemCode }}</td>
                    <td style="min-width:104px"><span class="fw-semibold">{{ i.itemName }}</span><br><span class="text-muted small">{{ i.dietaryLabel || 'Regular' }}</span></td>
                    <td class="text-muted">{{ i.categoryName }}</td>
                    <td class="num text-nowrap">₹{{ i.price }}</td>
                    <td><app-status-badge [status]="i.availabilityStatus" /></td>
                    <td class="text-end text-nowrap">
                      <span class="row-actions">
                        <button type="button" class="action-btn" (click)="edit(i)" title="Edit menu item" aria-label="Edit menu item"><i class="bi bi-pencil"></i>Edit</button>
                        <button type="button" class="action-btn danger" (click)="remove(i)" title="Delete menu item" aria-label="Delete menu item"><i class="bi bi-trash"></i>Delete</button>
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
          <h2 class="h5 mb-3">{{ editingId() ? 'Edit menu item' : 'Add menu item' }}</h2>
          <div class="row g-2 mb-3">
            <div class="col-5">
              <label class="form-label" for="itemCode">Item code *</label>
              <input id="itemCode" class="form-control" formControlName="itemCode" [class.is-invalid]="err('itemCode')" placeholder="MAIN-01">
              @if (err('itemCode'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            </div>
            <div class="col-7">
              <label class="form-label" for="itemPrice">Price (₹) *</label>
              <input id="itemPrice" type="number" min="0.01" step="0.01" class="form-control" formControlName="price" [class.is-invalid]="err('price')">
              @if (err('price'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            </div>
          </div>
          <div class="mb-3">
            <label class="form-label" for="itemImage">Photo URL</label>
            <input id="itemImage" class="form-control" formControlName="imageUrl" placeholder="https://… (optional)">
            <div class="form-text">Paste an image link — shown as a thumbnail in the list. Leave blank for initials.</div>
          </div>
          <div class="mb-3">
            <label class="form-label" for="itemName">Item name *</label>
            <input id="itemName" class="form-control" formControlName="itemName" [class.is-invalid]="err('itemName')" placeholder="e.g. Butter Chicken">
            @if (err('itemName'); as m) { <div class="invalid-feedback">{{ m }}</div> }
          </div>
          <div class="mb-3">
            <label class="form-label" for="itemCat">Category *</label>
            <select id="itemCat" class="form-select" formControlName="categoryId" [class.is-invalid]="err('categoryId')">
              <option [ngValue]="null">Choose a category…</option>
              @for (c of categories(); track c.categoryId) { <option [ngValue]="c.categoryId">{{ c.categoryName }}</option> }
            </select>
            @if (err('categoryId'); as m) { <div class="invalid-feedback">{{ m }}</div> }
            @if (categories().length === 0) { <div class="form-text">Create a menu category first.</div> }
          </div>
          <div class="row g-2 mb-4">
            <div class="col-6">
              <label class="form-label" for="itemDiet">Dietary label</label>
              <select id="itemDiet" class="form-select" formControlName="dietaryLabel">
                <option>Regular</option><option>Vegetarian</option><option>Vegan</option><option>Non-Veg</option><option>Gluten-Free</option><option>Jain</option>
              </select>
            </div>
            <div class="col-6">
              <label class="form-label" for="itemStatus">Availability</label>
              <select id="itemStatus" class="form-select" formControlName="availabilityStatus">
                <option>AVAILABLE</option><option>UNAVAILABLE</option><option>SEASONAL</option>
              </select>
            </div>
          </div>
          <div class="d-flex gap-2">
            <button type="submit" class="btn btn-accent" [disabled]="saving()"><i class="bi bi-check-lg me-1"></i>{{ saving() ? 'Saving…' : editingId() ? 'Save changes' : 'Add item' }}</button>
            @if (editingId()) { <button type="button" class="btn btn-outline-secondary" (click)="reset()">Cancel edit</button> }
          </div>
        </form>
      </section>
    </div>
  `,
})
export class MenuItems implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FeedbackService);
  private builder = inject(FormBuilder);

  items = signal<MenuItem[]>([]);
  categories = signal<MenuCategory[]>([]);
  filtered = signal<MenuItem[]>([]);
  loading = signal(true);
  saving = signal(false);
  editingId = signal<number | null>(null);
  searchCtl = this.builder.control('');
  statusCtl = this.builder.control('');

  form = this.builder.group({
    itemCode: ['', [Validators.required, Validators.maxLength(30)]],
    itemName: ['', [Validators.required, Validators.maxLength(120)]],
    categoryId: [null as number | null, Validators.required],
    price: [null as number | null, [Validators.required, Validators.min(0.01)]],
    dietaryLabel: ['Regular'],
    availabilityStatus: ['AVAILABLE'],
    imageUrl: [''],
  });

  err(name: string) { return fieldError(this.form, name); }

  ngOnInit() {
    this.searchCtl.valueChanges.subscribe(() => this.applyFilter());
    this.statusCtl.valueChanges.subscribe(() => this.applyFilter());
    this.load();
    this.api.categories().subscribe({ next: c => this.categories.set(c), error: e => this.fb.error(ApiService.errorMessage(e)) });
  }

  load() {
    this.loading.set(true);
    this.api.menuItems().subscribe({
      next: list => { this.items.set(list); this.applyFilter(); this.loading.set(false); },
      error: err => { this.loading.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }

  applyFilter() {
    const q = (this.searchCtl.value ?? '').trim().toLowerCase();
    const st = this.statusCtl.value ?? '';
    this.filtered.set(this.items().filter(i =>
      (!q || i.itemName.toLowerCase().includes(q) || i.itemCode.toLowerCase().includes(q) || i.categoryName.toLowerCase().includes(q)) &&
      (!st || i.availabilityStatus === st)));
  }

  edit(i: MenuItem) {
    this.editingId.set(i.menuItemId);
    this.form.patchValue({ itemCode: i.itemCode, itemName: i.itemName, categoryId: i.categoryId, price: i.price, dietaryLabel: i.dietaryLabel, availabilityStatus: i.availabilityStatus, imageUrl: i.imageUrl ?? '' });
    this.form.markAsPristine();
  }

  reset() { this.editingId.set(null); this.form.reset({ itemCode: '', itemName: '', categoryId: null, price: null, dietaryLabel: 'Regular', availabilityStatus: 'AVAILABLE', imageUrl: '' }); }

  initials(name: string): string {
    return name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const body = this.form.getRawValue();
    const id = this.editingId();
    const call = id ? this.api.updateMenuItem(id, body) : this.api.createMenuItem(body);
    call.subscribe({
      next: () => { this.saving.set(false); this.fb.success(id ? 'Menu item updated.' : 'Menu item added.'); this.reset(); this.load(); },
      error: err => { this.saving.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }

  async remove(i: MenuItem) {
    if (!await this.fb.confirm('Delete menu item?', `"${i.itemName}" will be permanently removed from the menu.`, 'Delete')) return;
    this.api.deleteMenuItem(i.menuItemId).subscribe({
      next: () => { this.fb.success('Menu item deleted.'); this.load(); },
      error: err => this.fb.error(ApiService.errorMessage(err)),
    });
  }
}
