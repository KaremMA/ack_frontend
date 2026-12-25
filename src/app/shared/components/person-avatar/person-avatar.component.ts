import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { AppConfigService } from '@core/services/app-config.service';

/** صورة الشخص، أو أول حرف من اسمه عند غيابها أو فشل تحميلها. */
@Component({
  selector: 'app-person-avatar',
  standalone: true,
  template: `
    @if (src() && !failed()) {
      <img class="person-avatar" [src]="src()" alt="" (error)="failed.set(true)" />
    } @else {
      <span class="person-avatar person-avatar-letter" aria-hidden="true">{{ letter() }}</span>
    }
  `,
})
export class PersonAvatar {
  private readonly config = inject(AppConfigService);

  readonly name = input.required<string>();
  readonly url = input<string | null>(null);

  protected readonly src = computed(() => this.config.mediaUrl(this.url()));
  protected readonly failed = linkedSignal({ source: this.src, computation: () => false });
  protected readonly letter = computed(() => this.name().trim().charAt(0) || '؟');
}
