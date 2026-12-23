import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy, Inject, forwardRef } from '@nestjs/common';
import { MercadoPagoService } from './mercado-pago.service';
import { MercadoPagoSyncService } from './mercado-pago-sync.service';
import { OrdersService } from '../orders/orders.service';

const CHECK_EVERY_MS = 15 * 60 * 1000;
const FIRST_CHECK_MS = 60 * 1000;

/** Estados de Mercado Pago en los que la plata todavía puede entrar. */
const IN_PROGRESS = ['pending', 'in_process', 'authorized', 'in_mediation'];

/**
 * Cancela los pedidos que nadie pagó y devuelve el stock que tenían reservado.
 * Antes de cancelar siempre se le pregunta a Mercado Pago: si no responde, el
 * pedido no se toca y se reintenta en la próxima vuelta.
 */
@Injectable()
export class UnpaidOrdersService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(UnpaidOrdersService.name);
  private readonly timers: NodeJS.Timeout[] = [];
  private running = false;

  constructor(
    private readonly mercadoPago: MercadoPagoService,
    private readonly sync: MercadoPagoSyncService,
    @Inject(forwardRef(() => OrdersService))
    private readonly orders: OrdersService,
  ) {}

  onApplicationBootstrap() {
    this.timers.push(
      setTimeout(() => void this.run(), FIRST_CHECK_MS),
      setInterval(() => void this.run(), CHECK_EVERY_MS),
    );
  }

  onModuleDestroy() {
    this.timers.forEach((timer) => clearTimeout(timer));
  }

  async run(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      for (const { id, orderNumber } of await this.orders.findExpiredUnpaid()) {
        try {
          const payments: any[] = await this.mercadoPago.getPaymentByOrderId(id);
          if (payments.some((p) => p.status === 'approved')) {
            // Se pagó pero el aviso nunca llegó.
            await this.sync.confirmOrder(id);
            continue;
          }
          if (payments.some((p) => IN_PROGRESS.includes(p.status))) continue;
          if (await this.orders.cancelUnpaid(id)) {
            this.logger.log(`Pedido ${orderNumber} cancelado por falta de pago; stock devuelto.`);
          }
        } catch (error: any) {
          this.logger.warn(`No se pudo revisar el pedido sin pagar ${orderNumber}: ${error?.message}`);
        }
      }
    } catch (error: any) {
      this.logger.error(`Falló la revisión de pedidos sin pagar: ${error?.message}`);
    } finally {
      this.running = false;
    }
  }
}
