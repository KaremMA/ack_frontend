import { Component, inject, OnInit } from '@angular/core';
import { AppConfigService } from '@core/services/app-config.service';

@Component({
  selector: 'app-root',
  standalone: false,
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private readonly config = inject(AppConfigService);

  ngOnInit(): void {
    this.config.init();
  }
}
