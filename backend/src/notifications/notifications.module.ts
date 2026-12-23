import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { Notification } from './entities/notification.entity';
import { UnsubscribeController } from './unsubscribe.controller';
import { MailModule } from '../mail/mail.module';
import { Broadcast } from './entities/broadcast.entity';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [TypeOrmModule.forFeature([Notification, Broadcast]), UsersModule, MailModule, PassportModule.register({ defaultStrategy: 'jwt' })],
  controllers: [UnsubscribeController, NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}