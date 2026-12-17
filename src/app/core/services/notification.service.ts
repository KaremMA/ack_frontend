import { Injectable, inject } from '@angular/core';
import { MessageService } from 'primeng/api';

export type NotificationSeverity = 'success' | 'info' | 'warn' | 'error';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly messages = inject(MessageService);
  private lastFingerprint: string | null = null;
  private lastShownAt = 0;
  private readonly dedupeWindowMs = 2500;

  success(summary: string, detail?: string): void {
    this.show('success', summary, detail);
  }

  info(summary: string, detail?: string): void {
    this.show('info', summary, detail);
  }

  warn(summary: string, detail?: string): void {
    this.show('warn', summary, detail);
  }

  error(summary: string, detail?: string): void {
    this.show('error', summary, detail);
  }

  clear(): void {
    this.messages.clear();
    this.lastFingerprint = null;
  }

  private show(severity: NotificationSeverity, summary: string, detail?: string): void {
    const fingerprint = `${severity}|${summary}|${detail ?? ''}`;
    const now = Date.now();
    if (fingerprint === this.lastFingerprint && now - this.lastShownAt < this.dedupeWindowMs) {
      return;
    }

    this.lastFingerprint = fingerprint;
    this.lastShownAt = now;

    this.messages.add({
      severity,
      summary,
      detail,
      life: severity === 'error' ? 6000 : 4000,
    });
  }
}
