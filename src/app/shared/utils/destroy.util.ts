import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MonoTypeOperatorFunction } from 'rxjs';

export function untilDestroyed<T>(): MonoTypeOperatorFunction<T> {
  return takeUntilDestroyed(inject(DestroyRef));
}
