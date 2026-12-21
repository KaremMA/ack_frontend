import { Directive, ElementRef, HostListener, inject } from '@angular/core';
import { FormGroupDirective } from '@angular/forms';
import {
  resolveShakeTarget,
  scheduleShakeInvalidFormFields,
  shakeFieldElement,
} from '@shared/utils/field-shake';

@Directive({
  selector: 'form[formGroup]',
  standalone: true,
})
export class RevealInvalidDirective {
  private readonly host = inject(ElementRef<HTMLFormElement>);
  private readonly formGroup = inject(FormGroupDirective);

  @HostListener('submit')
  protected onSubmit(): void {
    const form = this.formGroup.form;
    if (form.valid) {
      return;
    }

    form.markAllAsTouched();
    scheduleShakeInvalidFormFields(this.host.nativeElement);
  }

  @HostListener('focusout', ['$event'])
  protected onFocusOut(event: FocusEvent): void {
    const root = this.host.nativeElement;
    const field = event.target;
    if (
      !(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) ||
      !root.contains(field)
    ) {
      return;
    }

    if (!field.classList.contains('ng-invalid') || !field.classList.contains('ng-touched')) {
      return;
    }

    queueMicrotask(() => shakeFieldElement(resolveShakeTarget(field)));
  }
}