import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toast } from 'primeng/toast';
import { AppConfigService } from '@core/services/app-config.service';
import { GlobalLoaderComponent } from '@shared/components/global-loader/global-loader.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toast, GlobalLoaderComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private readonly config = inject(AppConfigService);

  ngOnInit(): void {
    this.config.init();
  }
}
