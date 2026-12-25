import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { catchError, EMPTY, Subject, switchMap } from 'rxjs';
import { AppConfigService } from '@core/services/app-config.service';
import { NotificationService } from '@core/services/notification.service';
import { ConfirmDialog, ConfirmDialogData } from '@shared/components/confirm-dialog/confirm-dialog';
import { appDialogOptions } from '@shared/dialog/app-dialog-options';
import { offcanvas } from '@shared/utils/offcanvas';
import { formatPrice } from '@shared/utils/price';
import { OrderReason, OrderReasonData } from '../order-reason/order-reason.component';
import { OrderDetails, OrderStatus } from '../order.models';
import {
  canAssign,
  canCancel,
  itemsByStore,
  NEXT_STEP,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  STATUS_META,
} from '../order.utils';
import { OrdersService } from '../orders.service';

@Component({
  selector: 'app-order-drawer',
  standalone: false,
  templateUrl: './order-drawer.component.html',
})
export class OrderDrawer implements OnInit, OnDestroy {
  private readonly api = inject(OrdersService);
  private readonly config = inject(AppConfigService);
  private readonly dialogs = inject(DialogService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly requests = new Subject<number>();
  private dialogRef: DynamicDialogRef<unknown> | null = null;

  readonly changed = output<void>();
  readonly assign = output<OrderDetails>();

  protected readonly orderId = signal<number | null>(null);
  protected readonly order = signal<OrderDetails | null>(null);
  protected readonly failed = signal(false);
  protected readonly working = signal(false);

  protected readonly groups = computed(() => {
    const order = this.order();
    return order ? itemsByStore(order) : [];
  });
  protected readonly events = computed(() => [...(this.order()?.history ?? [])].reverse());
  protected readonly next = computed(() => {
    const order = this.order();
    return order ? (NEXT_STEP[order.status] ?? null) : null;
  });
  /** الجاهزة بلا وكيل: الخطوة التالية هي الإسناد نفسه. */
  protected readonly needsAgent = computed(
    () => this.order()?.status === OrderStatus.Ready && !this.order()?.agent,
  );

  protected readonly statuses = STATUS_META;
  protected readonly methods = PAYMENT_METHODS;
  protected readonly payments = PAYMENT_STATUSES;
  protected readonly out = OrderStatus.OutForDelivery;
  protected readonly price = formatPrice;
  protected readonly assignable = canAssign;
  protected readonly cancellable = canCancel;

  ngOnInit(): void {
    this.requests
      .pipe(
        switchMap((id) =>
          this.api.get(id).pipe(
            catchError(() => {
              this.failed.set(true);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((order) => {
        this.failed.set(false);
        this.order.set(order);
      });
  }

  ngOnDestroy(): void {
    this.dialogRef?.close();
    offcanvas(this.panel().nativeElement)?.dispose();
  }

  open(id: number): void {
    if (this.orderId() !== id) {
      this.order.set(null);
    }
    this.orderId.set(id);
    this.refresh();
    offcanvas(this.panel().nativeElement)?.show();
  }

  refresh(): void {
    const id = this.orderId();
    if (id !== null) {
      this.failed.set(false);
      this.requests.next(id);
    }
  }

  protected image(url: string | null): string | null {
    return this.config.mediaUrl(url);
  }

  protected advance(order: OrderDetails): void {
    const step = NEXT_STEP[order.status];
    if (!step) {
      return;
    }
    if (step.to !== OrderStatus.Delivered) {
      this.move(order, step.to);
      return;
    }
    const cash = order.paymentMethod === 0;
    this.ask<ConfirmDialogData>(
      ConfirmDialog,
      {
        title: 'تأكيد التسليم',
        message: cash
          ? `هل استلم «${order.recipientName}» الطلبية ودُفع ${formatPrice(order.totalAmount)}؟ ستُسجل مدفوعة، ولا يمكن التراجع.`
          : `هل استلم «${order.recipientName}» الطلبية؟ لا يمكن التراجع عن التسليم.`,
        confirmLabel: 'تم التسليم',
        icon: 'bi bi-check-circle',
        tone: 'success',
      },
      (result) => result === true && this.move(order, step.to),
    );
  }

  protected fail(order: OrderDetails): void {
    this.askReason(order, OrderStatus.Ready, {
      title: 'تعذر التسليم',
      message: 'تعود الطلبية إلى «جاهزة» مع الوكيل نفسه.',
      confirmLabel: 'تسجيل التعذر',
      icon: 'bi bi-arrow-counterclockwise',
    });
  }

  protected cancel(order: OrderDetails): void {
    this.askReason(order, OrderStatus.Cancelled, {
      title: `إلغاء الطلبية #${order.id}`,
      message: 'لا يمكن إعادة فتح الطلبية بعد الإلغاء.',
      confirmLabel: 'إلغاء الطلبية',
      icon: 'bi bi-x-circle',
    });
  }

  private askReason(order: OrderDetails, status: OrderStatus, data: OrderReasonData): void {
    this.ask<OrderReasonData>(OrderReason, data, (result) => {
      if (typeof result === 'string' && result) {
        this.move(order, status, result);
      }
    });
  }

  private ask<D>(
    component: typeof ConfirmDialog | typeof OrderReason,
    data: D,
    done: (result: unknown) => void,
  ): void {
    this.dialogRef?.close();
    const ref = this.dialogs.open<unknown, D>(
      component,
      appDialogOptions<D>({ width: '30rem', data }),
    );
    this.dialogRef = ref;
    ref?.onClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(done);
  }

  private move(order: OrderDetails, status: OrderStatus, note?: string): void {
    if (this.working()) {
      return;
    }
    this.working.set(true);
    this.api
      .changeStatus(order.id, order.status, status, note)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.working.set(false);
          if (this.orderId() === updated.id) {
            this.order.set(updated);
          }
          this.notifications.success(`الطلبية #${updated.id}: ${STATUS_META[updated.status].label}`);
          this.changed.emit();
        },
        error: () => {
          // قد يكون مستخدم آخر غيّرها؛ اعرض حالتها الحقيقية.
          this.working.set(false);
          this.refresh();
          this.changed.emit();
        },
      });
  }
}
