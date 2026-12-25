import { Routes } from '@angular/router';
import { adminGuard } from '@core/auth/auth.guard';
import { MainLayoutComponent } from '@layouts/main-layout/main-layout.component';
import { AuthLayoutComponent } from '@layouts/auth-layout/auth-layout.component';
import { BlankPage } from '@shared/components/blank/blank.page';
import { NotFoundComponent } from '@shared/components/not-found/not-found.component';

export const routes: Routes = [
  {
    path: 'auth',
    component: AuthLayoutComponent,
    loadChildren: () => import('@features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [adminGuard],
    children: [
      { path: '', component: BlankPage },
      { path: 'products', component: BlankPage },
      { path: 'stores', component: BlankPage },
      { path: 'orders', component: BlankPage },
      {
  path: 'users',
  loadChildren: () =>
    import('@features/sys-permission/sys-permission-layout/sys_permission.route').then(
      (m) => m.SYS_PERMISSION_ROUTES,
    ),
},
      {
        path: 'tools',
        loadChildren: () =>
          import('@features/tools/tools.routes').then((m) => m.TOOLS_ROUTES),
      },
      {
        path: 'account',
        loadChildren: () => import('@features/account/account.routes').then((m) => m.ACCOUNT_ROUTES),
      },
    ],
  },

  { path: '**', component: NotFoundComponent },
  
];
