import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { FeedbackService } from '../../core/feedback.service';
import { MenuCategory } from '../../core/models';
import { StatusBadge } from '../../shared/status-badge';
import { fieldError } from '../../core/form-helpers';

@Component({
  selector: 'app-menu-categories',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, StatusBadge],
  template: `
    <h1 class="page-title mb-1">Menu categories</h1>
    <p class="page-sub mb-4">Groups that organise menu items — for example Starters, Main Course or Desserts. A category with items cannot be deleted.</p>

    <div class="row g-3">
      <section class="col-lg-8">
        <div class="panel panel-pad">
          <div class="toolbar mb-3">
            <div class="search-box">
              <i class="bi bi-search"></i>
              <input class="form-control" placeholder="Search categories…" aria-label="Search categories" [formControl]="searchCtl">
            </div>
            <span class="text-muted">{{ filtered().length }} categor{{ filtered().length === 1 ? 'y' : 'ies' }}</span>
          </div>
          @if (loading()) { <div class="skel-lines" aria-busy="true"><div class="skel-line w80"></div><div class="skel-line w60"></div></div> }
          @else if (filtered().length === 0) {
            <div class="empty-state"><i class="bi bi-tags"></i>{{ items().length === 0 ? 'No categories yet — add the first one using the form.' : 'Nothing matches your search.' }}</div>
          } @else {
            <div class="table-responsive">
              <table class="table mb-0">
                <thead><tr><th>Category</th><th>Description</th><th>Status</th><th class="text-end">Actions</th></tr></thead>
                <tbody>
                  @for (c of filtered(); track c.categoryId) {
                    <tr>
                      <td class="fw-semibold">{{ c.categoryName }}</td>
                      <td class="text-muted">{{ c.description || '—' }}</td>
                      <td><app-status-badge [status]="c.active ? 'ACTIVE' : 'INACTIVE'" /></td>
                      <td class="text-end text-nowrap">
                        <span class="row-actions">
                          <button type="button" class="action-btn" (click)="edit(c)" title="Edit category" aria-label="Edit category"><i class="bi bi-pencil"></i>Edit</button>
                          <button type="button" class="action-btn danger" (click)="remove(c)" title="Delete category" aria-label="Delete category"><i class="bi bi-trash"></i>Delete</button>
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </section>

      <section class="col-lg-4">
        <form class="panel panel-pad form-panel" [formGroup]="form" (ngSubmit)="save()" novalidate>
          <h2 class="h5 mb-3">{{ editingId() ? 'Edit category' : 'Add category' }}</h2>
          <div class="mb-3">
            <label class="form-label" for="catName">Category name *</label>
            <input id="catName" class="form-control" formControlName="categoryName" [class.is-invalid]="err('categoryName')" placeholder="e.g. Starters">
            @if (err('categoryName'); as m) { <div class="invalid-feedback">{{ m }}</div> }
          </div>
          <div class="mb-3">
            <label class="form-label" for="catDesc">Description</label>
            <textarea id="catDesc" class="form-control" rows="3" formControlName="description" placeholder="What belongs in this group?"></textarea>
          </div>
          <div class="form-check mb-4">
            <input class="form-check-input" type="checkbox" id="catActive" formControlName="active">
            <label class="form-check-label" for="catActive">Active (visible for new menu items)</label>
          </div>
          <div class="d-flex gap-2">
            <button type="submit" class="btn btn-accent" [disabled]="saving()"><i class="bi bi-check-lg me-1"></i>{{ saving() ? 'Saving…' : editingId() ? 'Save changes' : 'Add category' }}</button>
            @if (editingId()) { <button type="button" class="btn btn-outline-secondary" (click)="reset()">Cancel edit</button> }
          </div>
        </form>
      </section>
    </div>
  `,
})
export class MenuCategories implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FeedbackService);
  private fbBuilder = inject(FormBuilder);

  items = signal<MenuCategory[]>([]);
  filtered = signal<MenuCategory[]>([]);
  loading = signal(true);
  saving = signal(false);
  editingId = signal<number | null>(null);
  searchText = '';
  searchCtl = this.fbBuilder.control('');

  form = this.fbBuilder.group({
    categoryName: ['', [Validators.required, Validators.maxLength(80)]],
    description: ['', Validators.maxLength(255)],
    active: [true],
  });

  err(name: string) { return fieldError(this.form, name); }

  ngOnInit() {
    this.searchCtl.valueChanges.subscribe(v => { this.searchText = v ?? ''; this.applyFilter(); });
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.categories().subscribe({
      next: list => { this.items.set(list); this.applyFilter(); this.loading.set(false); },
      error: err => { this.loading.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }

  applyFilter() {
    const q = this.searchText.trim().toLowerCase();
    this.filtered.set(q ? this.items().filter(c => c.categoryName.toLowerCase().includes(q)) : this.items());
  }

  edit(c: MenuCategory) {
    this.editingId.set(c.categoryId);
    this.form.patchValue({ categoryName: c.categoryName, description: c.description ?? '', active: c.active });
    this.form.markAsPristine();
  }

  reset() { this.editingId.set(null); this.form.reset({ categoryName: '', description: '', active: true }); }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const body = this.form.getRawValue();
    const id = this.editingId();
    const call = id ? this.api.updateCategory(id, body) : this.api.createCategory(body);
    call.subscribe({
      next: () => { this.saving.set(false); this.fb.success(id ? 'Category updated.' : 'Category added.'); this.reset(); this.load(); },
      error: err => { this.saving.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }

  async remove(c: MenuCategory) {
    if (!await this.fb.confirm('Delete category?', `"${c.categoryName}" will be permanently deleted.`, 'Delete')) return;
    this.api.deleteCategory(c.categoryId).subscribe({
      next: () => { this.fb.success('Category deleted.'); this.load(); },
      error: err => this.fb.error(ApiService.errorMessage(err)),
    });
  }
}
