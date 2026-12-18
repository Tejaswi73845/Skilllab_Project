import { Routes } from '@angular/router';
import { Dashboard } from './pages/dashboard/dashboard';
import { Reservations } from './pages/reservations/reservations';
import { MenuItems } from './pages/menu-items/menu-items';
import { MenuCategories } from './pages/menu-categories/menu-categories';
import { DiningTables } from './pages/dining-tables/dining-tables';
import { Customers } from './pages/customers/customers';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: Dashboard },
  { path: 'reservations', component: Reservations },
  { path: 'menu-items', component: MenuItems },
  { path: 'menu-categories', component: MenuCategories },
  { path: 'dining-tables', component: DiningTables },
  { path: 'customers', component: Customers },
  { path: '**', redirectTo: 'dashboard' },
];
