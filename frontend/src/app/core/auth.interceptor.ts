import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, retry, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token;
  const authed = token && req.url.startsWith('/api') && !req.url.includes('/api/auth/login')
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;
  // GETs are idempotent: retry once on transient network resets (dev proxy socket reuse)
  const source = req.method === 'GET' ? next(authed).pipe(retry({ count: 2, delay: 300 })) : next(authed);
  return source.pipe(
    catchError(err => {
      if (err?.status === 401 && !req.url.includes('/api/auth/')) {
        auth.logout();
        router.navigateByUrl('/login');
      }
      return throwError(() => err);
    }),
  );
};
