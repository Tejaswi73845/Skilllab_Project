import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; kind: 'success' | 'error' | 'info'; message: string; }
interface ConfirmReq { title: string; message: string; confirmLabel: string; resolve: (v: boolean) => void; }

@Injectable({ providedIn: 'root' })
export class FeedbackService {
  toasts = signal<Toast[]>([]);
  confirmReq = signal<ConfirmReq | null>(null);
  private seq = 0;

  success(message: string) { this.push('success', message); }
  error(message: string) { this.push('error', message); }
  info(message: string) { this.push('info', message); }
  dismiss(id: number) { this.toasts.update(t => t.filter(x => x.id !== id)); }

  private push(kind: Toast['kind'], message: string) {
    const id = ++this.seq;
    this.toasts.update(t => [...t, { id, kind, message }]);
    setTimeout(() => this.dismiss(id), 5000);
  }

  confirm(title: string, message: string, confirmLabel = 'Confirm'): Promise<boolean> {
    return new Promise(resolve => this.confirmReq.set({ title, message, confirmLabel, resolve }));
  }
  answer(v: boolean) {
    const r = this.confirmReq();
    this.confirmReq.set(null);
    r?.resolve(v);
  }
}
