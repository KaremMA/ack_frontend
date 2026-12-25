import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';
import { SharedModule } from '@shared/shared.module';
import { AgentsPage } from './agents.page';
import { AGENTS_ROUTES } from './agents.routes';

@NgModule({
  declarations: [AgentsPage],
  imports: [SharedModule, AgGridAngular, RouterModule.forChild(AGENTS_ROUTES)],
})
export class AgentsModule {}
