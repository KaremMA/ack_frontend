import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { Toast } from 'primeng/toast';
import { App } from './app';
import { appConfig } from './app.config';
import { MainLayoutComponent } from '@layouts/main-layout/main-layout.component';
import { AuthLayoutComponent } from '@layouts/auth-layout/auth-layout.component';
import { BlankPage } from '@shared/components/blank/blank.page';
import { NotFoundComponent } from '@shared/components/not-found/not-found.component';
import { SharedModule } from '@shared/shared.module';

@NgModule({
  declarations: [App, MainLayoutComponent, AuthLayoutComponent, BlankPage, NotFoundComponent],
  imports: [BrowserModule, RouterModule, SharedModule, Toast],
  providers: appConfig.providers,
  bootstrap: [App],
})
export class AppModule {}
