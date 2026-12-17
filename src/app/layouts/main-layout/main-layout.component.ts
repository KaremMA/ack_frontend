import { AfterViewInit, Component, inject, OnDestroy, OnInit } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { NotificationService } from '@core/services/notification.service';
import { UserSessionService } from '@core/services/user-session.service';
import { BasaltShellService } from './basalt-shell.service';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent implements OnInit, AfterViewInit, OnDestroy {
  protected readonly session = inject(UserSessionService);
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly shell = inject(BasaltShellService);

  ngOnInit(): void {
    document.body.classList.add('basalt-doc');
  }

  ngAfterViewInit(): void {
    void this.shell.mount();
  }

  ngOnDestroy(): void {
    document.body.classList.remove('basalt-doc');
    for (const part of Array.from(document.body.children)) {
      if (part instanceof HTMLElement) part.inert = false;
    }
    document.getElementById('basalt-mainmenu-pop')?.remove();
  }

  protected accountInitials(): string {
    const name = this.session.user()?.username?.trim() ?? '';
    if (!name) return '؟';
    const parts = name.split(/\s+/).filter(Boolean);
    const letters = parts.length > 1 ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}` : name.slice(0, 2);
    return letters.toLocaleUpperCase('ar');
  }

  protected logout(): void {
    this.auth.logout().subscribe({
      next: () => {
        this.notifications.success('تم تسجيل الخروج');
        void this.router.navigateByUrl('/auth/login');
      },
      error: () => {
        this.session.clearSession();
        this.notifications.info('تم إنهاء الجلسة محلياً');
        void this.router.navigateByUrl('/auth/login');
      },
    });
  }
}
