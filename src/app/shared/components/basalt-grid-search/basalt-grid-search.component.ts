import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';

@Component({
  selector: 'app-basalt-grid-search',
  standalone: true,
  templateUrl: './basalt-grid-search.component.html',
  styleUrl: './basalt-grid-search.component.scss',
})
export class BasaltGridSearchComponent {
  @Input({ required: true }) inputId!: string;
  @Input() placeholder = '';
  @Input() value = '';

  @Output() readonly valueChange = new EventEmitter<string>();
  @Output() readonly submitted = new EventEmitter<string>();

  @ViewChild('searchInput')
  private readonly searchInput?: ElementRef<HTMLInputElement>;

  protected onInput(event: Event): void {
    const next = (event.target as HTMLInputElement).value;
    this.valueChange.emit(next);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    const next = this.searchInput?.nativeElement.value ?? this.value;
    this.valueChange.emit(next);
    this.submitted.emit(next);
  }
}