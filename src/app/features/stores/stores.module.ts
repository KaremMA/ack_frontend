import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';
import { SharedModule } from '@shared/shared.module';
import { STORES_ROUTES } from './stores.routes';
import { StoresPage } from './stores.page';

@NgModule({
  declarations: [StoresPage],
  imports: [SharedModule, AgGridAngular, RouterModule.forChild(STORES_ROUTES)],
})
export class StoresModule {}
