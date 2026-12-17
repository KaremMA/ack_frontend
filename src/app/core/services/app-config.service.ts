import { Injectable, inject, signal } from '@angular/core';
import { environment } from '@env/environment';
import { StorageService } from './storage.service';

export type AppDirection = 'rtl';
export type AppLocale = 'ar';

@Injectable({ providedIn: 'root' })
export class AppConfigService {
  private readonly storage = inject(StorageService);
  private readonly directionKey = 'direction';
  private readonly localeKey = 'locale';

  readonly apiBaseUrl = environment.apiBaseUrl;
  readonly appName = environment.appName;
  readonly production = environment.production;

  readonly direction = signal<AppDirection>('rtl');
  readonly locale = signal<AppLocale>('ar');

  constructor() {
    this.hydrate();
  }

  init(): void {
    this.applyDocumentAttributes();
  }

  private hydrate(): void {
    this.locale.set('ar');
    this.direction.set('rtl');
    this.storage.setRaw(this.localeKey, 'ar');
    this.storage.setRaw(this.directionKey, 'rtl');
  }

  private applyDocumentAttributes(): void {
    const root = document.documentElement;
    root.setAttribute('dir', 'rtl');
    root.setAttribute('lang', 'ar');
  }
}
