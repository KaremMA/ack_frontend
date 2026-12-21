import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GlobalLoaderComponent } from './components/global-loader/global-loader.component';
import { BasaltGridSearchComponent } from './components/basalt-grid-search/basalt-grid-search.component';
import { RevealInvalidDirective } from './directives/reveal-invalid.directive';

@NgModule({
  declarations: [GlobalLoaderComponent],
  imports: [CommonModule, RevealInvalidDirective, BasaltGridSearchComponent],
  exports: [CommonModule, GlobalLoaderComponent, RevealInvalidDirective, BasaltGridSearchComponent],
})
export class SharedModule {}
