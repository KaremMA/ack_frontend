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
    loadChildren: () => import('@features/auth/auth.module').then((m) => m.AuthModule),
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [adminGuard],
    children: [
      { path: '', component: BlankPage },
      {
        path: 'products',
        loadChildren: () =>
          import('@features/products/products.module').then((m) => m.ProductsModule),
      },
      {
        path: 'stores',
        loadChildren: () => import('@features/stores/stores.module').then((m) => m.StoresModule),
      },
      {
        path: 'orders',
        loadChildren: () => import('@features/orders/orders.module').then((m) => m.OrdersModule),
      },
      {
        path: 'agents',
        loadChildren: () => import('@features/agents/agents.module').then((m) => m.AgentsModule),
      },
      {
        path: 'users',
        loadChildren: () =>
          import('@features/sys-permission/sys-permission-layout/sys_permission.route').then(
            (m) => m.SYS_PERMISSION_ROUTES,
          ),
      },
      {
        path: 'tools',
        loadChildren: () => import('@features/tools/tools.module').then((m) => m.ToolsModule),
      },
      {
        path: 'account',
        loadChildren: () => import('@features/account/account.module').then((m) => m.AccountModule),
      },
    ],
  },

  { path: '**', component: NotFoundComponent },
];
