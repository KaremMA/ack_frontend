import { Routes } from '@angular/router';
import { SysPermissionLayoutComponent } from '../sys-permission-layout/sys-permission.layout';

export const SYS_PERMISSION_ROUTES: Routes = [
  {
    path: '',
    component: SysPermissionLayoutComponent,
    children: [
      { path: '', redirectTo: 'users', pathMatch: 'full' },
      {
        path: 'users',
        loadComponent: () => import('../users/users.page').then((m) => m.UsersPage),
      },
      {
        path: 'groups',
        loadComponent: () => import('../groups/groups.page').then((m) => m.GroupsPage),
      },
      {
        path: 'group-permissions',
        loadComponent: () =>
          import('../group-permissions/group-permissions.page').then(
            (m) => m.GroupPermissionsPage,
          ),
      },
    ],
  },
];
