import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { MercadoPagoService } from './mercado-pago.service';
import { MercadoPagoController } from './mercado-pago.controller';
import { Payment } from './entities/payment.entity';
import { MercadoPagoWebhookController } from './mercado-pago-webhook.controller';
import { OrdersModule } from '../orders/orders.module';
import { UnpaidOrdersService } from './unpaid-orders.service';
import { MercadoPagoSyncService } from './mercado-pago-sync.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Payment]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    ConfigModule,
    HttpModule,
    forwardRef(() => OrdersModule),
  ],
  controllers: [PaymentsController, MercadoPagoController, MercadoPagoWebhookController],
  providers: [
    PaymentsService,
    MercadoPagoService,
    MercadoPagoSyncService,
    UnpaidOrdersService,
  ],
  exports: [PaymentsService, MercadoPagoService],
})
export class PaymentsModule {}