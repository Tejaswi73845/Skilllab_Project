import { Injectable, signal } from '@angular/core';
import { AppSettings } from './models';

export type ThemeMode = 'light' | 'dark';
export type ThemeAccent = 'terracotta' | 'olive' | 'teal' | 'navy';

export const ACCENT_PRESETS: { id: ThemeAccent; label: string; hex: string }[] = [
  { id: 'terracotta', label: 'Terracotta', hex: '#9a3412' },
  { id: 'olive', label: 'Olive', hex: '#4f6128' },
  { id: 'teal', label: 'Teal', hex: '#0f766e' },
  { id: 'navy', label: 'Navy', hex: '#1e40af' },
];

@Injectable({ providedIn: 'root' })
export class ThemeService {
  mode = signal<ThemeMode>('light');
  accent = signal<ThemeAccent>('terracotta');

  /** Apply a theme saved in Settings (called on login/app start). */
  applyFromSettings(s: Pick<AppSettings, 'themeMode' | 'themeAccent'>) {
    this.mode.set(s.themeMode === 'dark' ? 'dark' : 'light');
    this.accent.set((['terracotta', 'olive', 'teal', 'navy'] as ThemeAccent[]).includes(s.themeAccent as ThemeAccent) ? s.themeAccent as ThemeAccent : 'terracotta');
    this.applyDom();
  }

  /** Live preview from the Settings picker (not saved until Save). */
  preview(mode: ThemeMode, accent: ThemeAccent) {
    this.mode.set(mode);
    this.accent.set(accent);
    this.applyDom();
  }

  private applyDom() {
    const el = document.documentElement;
    el.dataset['theme'] = this.mode();
    el.dataset['bsTheme'] = this.mode();
    el.dataset['accent'] = this.accent();
  }
}
