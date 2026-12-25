import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '@shared/shared.module';
import { ProductCard } from './product-card/product-card.component';
import { ProductFiltersPanel } from './product-filters/product-filters.component';
import { ProductMenu } from './product-menu/product-menu.component';
import { ProductPicture } from './product-picture/product-picture.component';
import { ProductPrice } from './product-price/product-price.component';
import { ProductQuickView } from './product-quick-view/product-quick-view.component';
import { ProductTable } from './product-table/product-table.component';
import { ProductsPage } from './products.page';
import { PRODUCTS_ROUTES } from './products.routes';

@NgModule({
  declarations: [
    ProductsPage,
    ProductFiltersPanel,
    ProductCard,
    ProductTable,
    ProductMenu,
    ProductPicture,
    ProductPrice,
    ProductQuickView,
  ],
  imports: [SharedModule, RouterModule.forChild(PRODUCTS_ROUTES)],
})
export class ProductsModule {}
