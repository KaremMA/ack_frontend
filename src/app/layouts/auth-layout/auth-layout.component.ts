import { Component } from '@angular/core';

@Component({
  selector: 'app-auth-layout',
  standalone: false,
  templateUrl: './auth-layout.component.html',
  styleUrl: './auth-layout.component.scss',
  host: {
    class: 'signin-body',
  },
})
export class AuthLayoutComponent {}
