import { Component, inject } from '@angular/core';
import { GlobalLoadingService } from '@core/services/global-loading.service';

@Component({
  selector: 'app-global-loader',
  standalone: false,
  templateUrl: './global-loader.component.html',
  styleUrl: './global-loader.component.scss',
})
export class GlobalLoaderComponent {
  protected readonly loading = inject(GlobalLoadingService);
}
