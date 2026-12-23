import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { Payment, PaymentMethod as PaymentMethodEntity, PaymentStatus } from './entities/payment.entity';
import { MercadoPagoService } from './mercado-pago.service';

export interface CreateMercadoPagoPreferenceInput {
  orderId: string;
  amount: number;
  items: Array<{
    id: string;
    name: string;
    image?: string;
    quantity: number;
    unitPrice: number;
  }>;
  customer: {
    email: string;
    name?: string;
    phone?: string;
  };
  shippingAddress: {
    province: string;
    city: string;
    postalCode: string;
    address: string;
    number?: string;
  } | undefined;
  successUrl: string;
  failureUrl: string;
  pendingUrl: string;
}

export interface CreateMercadoPagoPreferenceResult {
  preferenceId: number;
  initPoint: string;
}

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly repo: Repository<Payment>,
    private readonly mercadoPagoService: MercadoPagoService,
  ) {}

  /**
   * Crea un pago PENDING para el flujo de MercadoPago Checkout Pro.
   * El webhook de MercadoPago lo confirmará/actualizará cuando el cliente pague.
   */
  async createPendingMercadoPago(orderId: string, amount: number): Promise<Payment> {
    const payment = this.repo.create({
      orderId,
      amount,
      method: PaymentMethodEntity.MERCADO_PAGO,
      status: PaymentStatus.PENDING,
      provider: 'MERCADO_PAGO_CHECKOUT_PRO',
      reference: `MP-${Date.now()}`,
      message: 'Pago pendiente. Redirigiendo al checkout de MercadoPago...',
    });

    return this.repo.save(payment);
  }

  /**
   * Aprueba un pago. `fromMercadoPago` = lo confirmó Mercado Pago: en ese caso
   * también vale si antes figuraba rechazado, porque el comprador puede fallar
   * con una tarjeta y pagar con otra en el mismo checkout.
   */
  async approve(id: string, fromMercadoPago = false): Promise<Payment> {
    const payment = await this.findOne(id);
    if (payment.status === PaymentStatus.REJECTED && !fromMercadoPago) {
      throw new BadRequestException('Un pago rechazado no puede aprobarse');
    }
    // En un solo paso y sólo si nadie lo aprobó antes: el webhook y la vuelta
    // del comprador pueden llegar a la vez, y se generarían dos guías.
    const result = await this.repo.update(
      { id, status: Not(PaymentStatus.APPROVED) },
      {
        status: PaymentStatus.APPROVED,
        approvedAt: new Date(),
        message: fromMercadoPago
          ? 'Pago aprobado por Mercado Pago.'
          : 'Pago aprobado por el administrador.',
      },
    );
    if (!result.affected) throw new BadRequestException('El pago ya fue aprobado');
    return this.findOne(id);
  }

  async reject(id: string, reason?: string): Promise<Payment> {
    const payment = await this.findOne(id);
    payment.status = PaymentStatus.REJECTED;
    payment.message = reason || 'Pago rechazado por el administrador.';
    return this.repo.save(payment);
  }

  async findOne(id: string): Promise<Payment> {
    const payment = await this.repo.findOne({ where: { id } });
    if (!payment) throw new NotFoundException('Pago no encontrado');
    return payment;
  }

  async findByOrder(orderId: string): Promise<Payment | null> {
    return this.repo.findOne({ where: { orderId } });
  }

  async findAll(): Promise<Payment[]> {
    return this.repo.find({ order: { createdAt: 'DESC' }, relations: { order: true } });
  }

  async createMercadoPagoPreference(input: CreateMercadoPagoPreferenceInput): Promise<CreateMercadoPagoPreferenceResult> {
    return this.mercadoPagoService.createPreference(
      input.orderId,
      input.amount,
      input.items,
      input.customer,
      input.shippingAddress,
      input.successUrl,
      input.failureUrl,
      input.pendingUrl,
    );
  }
}