import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { FeedbackService } from '../../core/feedback.service';
import { AuthService } from '../../core/auth.service';
import { fieldError } from '../../core/form-helpers';
import { ThemeService, ACCENT_PRESETS } from '../../core/theme.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <h1 class="page-title mb-1">Settings</h1>
    <p class="page-sub mb-4">Restaurant name and booking rules. Changes apply to the next reservation immediately — no restart needed.</p>

    @if (!auth.isAdmin()) {
      <div class="panel panel-pad"><div class="empty-state"><i class="bi bi-lock"></i>Settings are ADMIN-only. Ask the manager account to change opening hours.</div></div>
    } @else {
      <form class="panel panel-pad form-panel" style="max-width:560px" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="mb-3">
          <label class="form-label" for="setName">Restaurant name</label>
          <input id="setName" class="form-control" formControlName="restaurantName" [class.is-invalid]="err('restaurantName')">
        </div>
        <div class="row g-2 mb-3">
          <div class="col-6">
            <label class="form-label" for="setOpen">Opening time *</label>
            <input id="setOpen" type="time" class="form-control" formControlName="openTime" [class.is-invalid]="err('openTime')">
            @if (err('openTime'); as m) { <div class="invalid-feedback">{{ m }}</div> }
          </div>
          <div class="col-6">
            <label class="form-label" for="setClose">Closing time *</label>
            <input id="setClose" type="time" class="form-control" formControlName="closeTime" [class.is-invalid]="err('closeTime')">
            @if (err('closeTime'); as m) { <div class="invalid-feedback">{{ m }}</div> }
          </div>
        </div>
        <div class="mb-4">
          <label class="form-label" for="setMax">Max reservation length (minutes) *</label>
          <input id="setMax" type="number" min="30" max="480" step="30" class="form-control" formControlName="maxDurationMinutes" [class.is-invalid]="err('maxDurationMinutes')">
          <div class="form-text">Bookings must be at least 30 minutes and no longer than this.</div>
          @if (err('maxDurationMinutes'); as m) { <div class="invalid-feedback">{{ m }}</div> }
        </div>

        <div class="border-top pt-3 mb-4">
          <div class="fw-semibold mb-1"><i class="bi bi-palette me-1"></i>Theme</div>
          <p class="text-muted small mb-3">Applies to every staff login. Pick a mode and accent — the preview updates instantly; Save stores it.</p>
          <div class="mb-3">
            <div class="form-label">Mode</div>
            <div class="theme-seg" role="group" aria-label="Theme mode">
              <button type="button" [class.selected]="form.value.themeMode === 'light'" (click)="setTheme('light', $any(form.value.themeAccent))"><i class="bi bi-sun me-1"></i>Light</button>
              <button type="button" [class.selected]="form.value.themeMode === 'dark'" (click)="setTheme('dark', $any(form.value.themeAccent))"><i class="bi bi-moon me-1"></i>Dark</button>
            </div>
          </div>
          <div>
            <div class="form-label">Accent</div>
            <div class="theme-swatches">
              @for (p of presets; track p.id) {
                <button type="button" class="swatch-wrap" (click)="setTheme($any(form.value.themeMode), p.id)" [attr.aria-label]="p.label + ' accent'">
                  <span class="swatch" [class.selected]="form.value.themeAccent === p.id" [style.background]="p.hex"></span>
                  <span class="swatch-name">{{ p.label }}</span>
                </button>
              }
            </div>
          </div>
        </div>
        <button type="submit" class="btn btn-accent" [disabled]="saving()"><i class="bi bi-check-lg me-1"></i>{{ saving() ? 'Saving…' : 'Save settings' }}</button>
      </form>
    }
  `,
})
export class Settings implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FeedbackService);
  private builder = inject(FormBuilder);
  private theme = inject(ThemeService);
  auth = inject(AuthService);
  presets = ACCENT_PRESETS;

  saving = signal(false);
  form = this.builder.group({
    restaurantName: ['', Validators.maxLength(120)],
    openTime: ['', Validators.required],
    closeTime: ['', Validators.required],
    maxDurationMinutes: [240, [Validators.required, Validators.min(30), Validators.max(480)]],
    themeMode: ['light'],
    themeAccent: ['terracotta'],
  });

  setTheme(mode: 'light' | 'dark', accent: 'terracotta' | 'olive' | 'teal' | 'navy') {
    const m = mode === 'dark' ? 'dark' : 'light';
    const a = accent ?? 'terracotta';
    this.form.patchValue({ themeMode: m, themeAccent: a });
    this.theme.preview(m, a);
  }

  err(name: string) { return fieldError(this.form, name); }

  ngOnInit() {
    if (!this.auth.isAdmin()) return;
    this.api.settings().subscribe({
      next: s => this.form.patchValue({ restaurantName: s.restaurantName, openTime: s.openTime.slice(0, 5), closeTime: s.closeTime.slice(0, 5), maxDurationMinutes: s.maxDurationMinutes, themeMode: s.themeMode ?? 'light', themeAccent: s.themeAccent ?? 'terracotta' }),
      error: e => this.fb.error(ApiService.errorMessage(e)),
    });
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    if (v.closeTime! <= v.openTime!) { this.fb.error('Closing time must be after opening time.'); return; }
    this.saving.set(true);
    this.api.updateSettings({ restaurantName: v.restaurantName ?? '', openTime: v.openTime ?? '', closeTime: v.closeTime ?? '', maxDurationMinutes: v.maxDurationMinutes ?? 240, themeMode: v.themeMode ?? 'light', themeAccent: v.themeAccent ?? 'terracotta' }).subscribe({
      next: s => { this.saving.set(false); this.form.patchValue(s); this.fb.success('Settings saved — booking rules updated.'); },
      error: err => { this.saving.set(false); this.fb.error(ApiService.errorMessage(err)); },
    });
  }
}
