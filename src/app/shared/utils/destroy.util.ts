import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MonoTypeOperatorFunction } from 'rxjs';

/** Convenience operator for unsubscribing with the current injection context. */
export function untilDestroyed<T>(): MonoTypeOperatorFunction<T> {
  return takeUntilDestroyed(inject(DestroyRef));
}
