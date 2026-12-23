import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { IsString, IsUUID } from 'class-validator';
import { NotificationsService } from './notifications.service';

export class UnsubscribeDto {
  @IsUUID()
  user: string;

  @IsString()
  token: string;
}

/** Público: el link de baja de los mails tiene que andar sin iniciar sesión. */
@Controller('notifications')
export class UnsubscribeController {
  constructor(private readonly service: NotificationsService) {}

  @Post('unsubscribe')
  @HttpCode(200)
  async unsubscribe(@Body() dto: UnsubscribeDto) {
    await this.service.unsubscribe(dto.user, dto.token);
    return { unsubscribed: true };
  }
}
