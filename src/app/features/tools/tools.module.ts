import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';
import { SharedModule } from '@shared/shared.module';
import { TOOLS_ROUTES } from './tools.routes';
import { ToolsPage } from './tools.page';

@NgModule({
  declarations: [ToolsPage],
  imports: [SharedModule, AgGridAngular, RouterModule.forChild(TOOLS_ROUTES)],
})
export class ToolsModule {}
