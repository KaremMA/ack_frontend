import { Injectable } from '@angular/core';
import { environment } from '@env/environment';

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly prefix = environment.storagePrefix;

  get<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(this.prefixed(key));
      if (raw === null) {
        return null;
      }
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  set<T>(key: string, value: T): void {
    localStorage.setItem(this.prefixed(key), JSON.stringify(value));
  }

  remove(key: string): void {
    localStorage.removeItem(this.prefixed(key));
  }

  getRaw(key: string): string | null {
    return localStorage.getItem(this.prefixed(key));
  }

  setRaw(key: string, value: string): void {
    localStorage.setItem(this.prefixed(key), value);
  }

  clearPrefixed(): void {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key?.startsWith(this.prefix)) {
        keys.push(key);
      }
    }
    keys.forEach((key) => localStorage.removeItem(key));
  }

  private prefixed(key: string): string {
    return `${this.prefix}${key}`;
  }
}
