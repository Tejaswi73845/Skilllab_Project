import { AbstractControl, FormGroup } from '@angular/forms';

export function fieldError(form: FormGroup, name: string): string | null {
  const c: AbstractControl | null = form.get(name);
  if (!c || (!c.touched && !c.dirty)) return null;
  if (c.hasError('required')) return 'This field is required';
  if (c.hasError('email')) return 'Enter a valid email address';
  if (c.hasError('pattern')) return 'Enter a valid phone number';
  if (c.hasError('min')) return `Minimum value is ${c.getError('min').min}`;
  if (c.hasError('max')) return `Maximum value is ${c.getError('max').max}`;
  if (c.hasError('minlength')) return `At least ${c.getError('minlength').requiredLength} characters`;
  if (c.hasError('maxlength')) return `At most ${c.getError('maxlength').requiredLength} characters`;
  return c.invalid ? 'Invalid value' : null;
}

export function todayISO(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
