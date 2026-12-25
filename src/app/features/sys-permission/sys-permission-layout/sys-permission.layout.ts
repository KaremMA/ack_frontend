import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

interface SysPermissionTab {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-sys-permission-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './sys-permission.layout.html',
  styleUrl: './sys-permission.layout.scss',
})
export class SysPermissionLayoutComponent {
  protected readonly tabs: SysPermissionTab[] = [
    { label: 'المستخدمون', route: 'users', icon: 'bi-people' },
    { label: 'المجموعات', route: 'groups', icon: 'bi-diagram-3' },
    { label: 'صلاحيات المجموعات', route: 'group-permissions', icon: 'bi-shield-check' },
  ];
}
