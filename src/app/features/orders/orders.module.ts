import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';
import { PersonAvatar } from '@shared/components/person-avatar/person-avatar.component';
import { SharedModule } from '@shared/shared.module';
import { OrderDrawer } from './order-drawer/order-drawer.component';
import { OrdersPageComponent } from './orders.page';
import { ORDERS_ROUTES } from './orders.routes';

@NgModule({
  declarations: [OrdersPageComponent, OrderDrawer],
  imports: [SharedModule, AgGridAngular, PersonAvatar, RouterModule.forChild(ORDERS_ROUTES)],
})
export class OrdersModule {}
