import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span class="badge status-badge" [class]="'badge status-badge st-' + normalized">{{ label }}</span>`,
})
export class StatusBadge {
  @Input() status = '';
  get normalized(): string { return (this.status || '').toUpperCase().replace(/\s+/g, '_'); }
  get label(): string {
    return this.normalized.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  }
}
