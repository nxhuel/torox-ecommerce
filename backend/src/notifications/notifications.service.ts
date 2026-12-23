import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationType } from './entities/notification.entity';
import { Broadcast } from './entities/broadcast.entity';
import { UsersService } from '../users/users.service';
import { UserRole, UserStatus } from '../users/entities/user.entity';
import { MailService } from '../mail/mail.service';

/** Resultado de un envío masivo, para mostrarle al admin qué pasó. */
export interface BroadcastResult {
  notified: number;
  /** null cuando se eligió enviar sólo por el sistema. */
  email: { sent: number; failed: number; unsubscribed: number; error?: string } | null;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly repo: Repository<Notification>,
    @InjectRepository(Broadcast)
    private readonly broadcastRepo: Repository<Broadcast>,
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly config: ConfigService,
  ) {}

  async createForUser(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    link?: string,
  ): Promise<Notification> {
    const notification = this.repo.create({ userId, type, title, message, link });
    return this.repo.save(notification);
  }

  async createForOrderCustomer(
    order: { userId?: string; customerEmail: string },
    type: NotificationType,
    title: string,
    message: string,
    link?: string,
  ): Promise<void> {
    if (order.userId) {
      await this.createForUser(order.userId, type, title, message, link);
      return;
    }
    // Guest orders: find a matching registered user by email, if any.
    const user = await this.usersService.findByEmail(order.customerEmail);
    if (user) {
      await this.createForUser(user.id, type, title, message, link);
    }
  }

  /**
   * Aviso interno para todos los administradores. El link identifica el aviso:
   * si ya existe para ese admin no se repite.
   */
  async createForAdmins(
    type: NotificationType,
    title: string,
    message: string,
    link: string,
  ): Promise<void> {
    const admins = await this.usersService.findAdmins();
    for (const admin of admins) {
      const exists = await this.repo.count({ where: { userId: admin.id, link } });
      if (!exists) await this.createForUser(admin.id, type, title, message, link);
    }
  }

  async broadcastToCustomers(
    type: NotificationType,
    title: string,
    message: string,
    link?: string,
    sendEmail = false,
  ): Promise<BroadcastResult> {
    const users = await this.usersService.findAll();
    const customers = users.filter((u) => u.role === UserRole.CUSTOMER);
    const notifications = customers.map((user) =>
      this.repo.create({ userId: user.id, type, title, message, link }),
    );
    if (notifications.length) await this.repo.save(notifications);
    // Se registra antes de mandar los mails: si algo falla, igual queda en el historial.
    const record = await this.broadcastRepo.save(
      this.broadcastRepo.create({ type, title, message, link, sendEmail, notified: notifications.length }),
    );
    if (!sendEmail) return { notified: notifications.length, email: null };

    const active = customers.filter((u) => u.status === UserStatus.ACTIVE);
    const recipients = active.filter((u) => u.acceptsMarketing);
    const result = await this.mailService.sendBroadcast(
      recipients.map((u) => ({
        email: u.email,
        firstName: u.firstName,
        unsubscribePath: `/baja?user=${u.id}&token=${this.unsubscribeToken(u.id)}`,
      })),
      { title, message, link },
    );
    await this.broadcastRepo.update(record.id, {
      emailSent: result.sent,
      emailFailed: result.failed,
    });
    return {
      notified: notifications.length,
      email: { ...result, unsubscribed: active.length - recipients.length },
    };
  }

  /** Firma del link de baja: evita que alguien dé de baja a otra persona. */
  private unsubscribeToken(userId: string): string {
    return createHmac('sha256', this.config.get<string>('JWT_SECRET', 'torox_secret'))
      .update(`baja-mails:${userId}`)
      .digest('hex');
  }

  async unsubscribe(userId: string, token: string): Promise<void> {
    const expected = Buffer.from(this.unsubscribeToken(userId));
    const received = Buffer.from(token);
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
      throw new BadRequestException('El link de baja no es válido');
    }
    await this.usersService.setAcceptsMarketing(userId, false);
  }

  async getBroadcasts(): Promise<Broadcast[]> {
    return this.broadcastRepo.find({ order: { createdAt: 'DESC' }, take: 20 });
  }

  async getForUser(userId: string): Promise<Notification[]> {
    return this.repo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async unreadCount(userId: string): Promise<number> {
    return this.repo.count({ where: { userId, isRead: false } });
  }

  async markRead(id: string, userId: string): Promise<Notification> {
    const notification = await this.repo.findOne({ where: { id, userId } });
    if (!notification) throw new NotFoundException('Notificación no encontrada');
    notification.isRead = true;
    return this.repo.save(notification);
  }

  async markAllRead(userId: string): Promise<void> {
    await this.repo.update({ userId, isRead: false }, { isRead: true });
  }
}