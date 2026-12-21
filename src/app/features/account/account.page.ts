import { Component, inject, OnInit, signal } from '@angular/core';
import { AuthService } from '@core/auth/auth.service';
import { CurrentUser } from '@core/models';
import { UserSessionService } from '@core/services/user-session.service';

@Component({
  selector: 'app-account-page',
  standalone: false,
  templateUrl: './account.page.html',
  styleUrl: './account.page.scss',
})
export class AccountPage implements OnInit {
  private readonly auth = inject(AuthService);
  protected readonly session = inject(UserSessionService);

  protected readonly profile = signal<CurrentUser | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.auth.me().subscribe({
      next: (user) => {
        this.profile.set(user);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('تعذر تحميل بيانات الحساب.');
        this.loading.set(false);
      },
    });
  }
}
