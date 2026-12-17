import { Injectable } from '@angular/core';

type TrackedListener = {
  target: Document | Window;
  type: string;
  listener: EventListenerOrEventListenerObject;
  options?: boolean | AddEventListenerOptions;
};

@Injectable({ providedIn: 'root' })
export class BasaltShellService {
  private readonly tracked: TrackedListener[] = [];
  private readonly restoreAdd: Array<() => void> = [];
  private bootstrapReady: Promise<void> | null = null;
  private queue: Promise<void> = Promise.resolve();

  mount(): Promise<void> {
    this.queue = this.queue.then(() => this.mountOnce());
    return this.queue;
  }

  private async mountOnce(): Promise<void> {
    document.getElementById('basalt-mainmenu-pop')?.remove();
    this.detachTracked();
    try {
      await this.ensureBootstrap();
      await this.loadChrome();
    } catch (error) {
      console.error(error);
    }
  }

  private ensureBootstrap(): Promise<void> {
    if ('bootstrap' in window) return Promise.resolve();
    this.bootstrapReady ??= this.inject('/vendor/bootstrap/js/bootstrap.bundle.min.js').catch((error: unknown) => {
      this.bootstrapReady = null;
      throw error;
    });
    return this.bootstrapReady;
  }

  private async loadChrome(): Promise<void> {
    this.patchAddEventListener(document);
    this.patchAddEventListener(window);
    try {
      await this.inject('/basalt/js/appearance.js');
      await this.inject('/basalt/js/menu.js');
      await this.inject('/basalt/js/basalt.js');
    } finally {
      this.restoreAddEventListener();
    }
  }

  private patchAddEventListener(target: Document | Window): void {
    const host = target as Document & { addEventListener: typeof document.addEventListener };
    const original = host.addEventListener.bind(host);
    host.addEventListener = ((
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | AddEventListenerOptions,
    ) => {
      if (type === 'DOMContentLoaded' && document.readyState !== 'loading') {
        const event = new Event('DOMContentLoaded');
        if (typeof listener === 'function') listener.call(document, event);
        else listener.handleEvent(event);
        return;
      }
      this.tracked.push({ target, type, listener, options });
      original(type, listener, options);
    }) as typeof document.addEventListener;
    this.restoreAdd.push(() => {
      host.addEventListener = original;
    });
  }

  private restoreAddEventListener(): void {
    while (this.restoreAdd.length) this.restoreAdd.pop()?.();
  }

  private detachTracked(): void {
    while (this.tracked.length) {
      const item = this.tracked.pop();
      if (!item) continue;
      item.target.removeEventListener(item.type, item.listener, item.options);
    }
  }

  private inject(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = false;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`تعذر تحميل ${src}`));
      document.body.appendChild(script);
    });
  }
}
