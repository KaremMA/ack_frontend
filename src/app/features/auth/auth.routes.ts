import { Routes } from '@angular/router';
import { guestGuard } from '@core/auth/auth.guard';
import { LoginPage } from './login/login.page';

export const AUTH_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: LoginPage, canActivate: [guestGuard] },
];
