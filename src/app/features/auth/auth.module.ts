import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '@shared/shared.module';
import { AUTH_ROUTES } from './auth.routes';
import { LoginPage } from './login/login.page';

@NgModule({
  declarations: [LoginPage],
  imports: [ReactiveFormsModule, SharedModule, RouterModule.forChild(AUTH_ROUTES)],
})
export class AuthModule {}
