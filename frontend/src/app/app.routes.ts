import { Routes } from '@angular/router';
import { Dashboard } from './pages/dashboard/dashboard';
import { Reservations } from './pages/reservations/reservations';
import { MenuItems } from './pages/menu-items/menu-items';
import { MenuCategories } from './pages/menu-categories/menu-categories';
import { DiningTables } from './pages/dining-tables/dining-tables';
import { Customers } from './pages/customers/customers';
import { Login } from './pages/login/login';
import { Settings } from './pages/settings/settings';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
  { path: 'reservations', component: Reservations, canActivate: [authGuard] },
  { path: 'menu-items', component: MenuItems, canActivate: [authGuard] },
  { path: 'menu-categories', component: MenuCategories, canActivate: [authGuard] },
  { path: 'dining-tables', component: DiningTables, canActivate: [authGuard] },
  { path: 'customers', component: Customers, canActivate: [authGuard] },
  { path: 'settings', component: Settings, canActivate: [authGuard] },
  { path: '**', redirectTo: 'dashboard' },
];
