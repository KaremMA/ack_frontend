import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ACCOUNT_ROUTES } from './account.routes';
import { AccountPage } from './account.page';

@NgModule({
  declarations: [AccountPage],
  imports: [CommonModule, RouterModule.forChild(ACCOUNT_ROUTES)],
})
export class AccountModule {}
