import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User, UserRole, UserStatus } from './entities/user.entity';

/**
 * Crea (o asciende) al administrador y al desarrollador al arrancar el backend.
 *
 * Sirve para bases nuevas (ej: la Postgres local del docker-compose), donde no
 * hay ningún admin y por lo tanto nadie puede entrar al panel.
 *
 * Administrador: ADMIN_EMAIL / ADMIN_PASSWORD.
 * Desarrollador: DEVELOPER_EMAIL / DEVELOPER_PASSWORD.
 *
 *  - Si el email no está definido → no hace nada.
 *  - Si el usuario no existe → lo crea con esa contraseña y ese rol.
 *  - Si existe con un rol menor → lo asciende (no toca la contraseña).
 */
@Injectable()
export class AdminBootstrapService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminBootstrapService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async onApplicationBootstrap() {
    await this.ensureUser('ADMIN', UserRole.ADMIN);
    await this.ensureUser('DEVELOPER', UserRole.DEVELOPER);
  }

  private async ensureUser(prefix: 'ADMIN' | 'DEVELOPER', role: UserRole) {
    const email = this.config.get<string>(`${prefix}_EMAIL`)?.trim().toLowerCase();
    if (!email) return;

    try {
      const existing = await this.users.findOne({ where: { email } });
      if (existing) {
        // Nunca baja a un desarrollador a administrador.
        if (existing.role !== role && existing.role !== UserRole.DEVELOPER) {
          existing.role = role;
          await this.users.save(existing);
          this.logger.warn(`Usuario ${email} ascendido a ${role}.`);
        }
        return;
      }

      const password = this.config.get<string>(`${prefix}_PASSWORD`);
      if (!password || password.length < 8) {
        this.logger.warn(
          `${prefix}_EMAIL=${email} no existe y ${prefix}_PASSWORD falta o tiene menos de 8 caracteres: no se creó el usuario.`,
        );
        return;
      }

      await this.users.save(
        this.users.create({
          email,
          password: await bcrypt.hash(password, 12),
          firstName: role === UserRole.DEVELOPER ? 'Desarrollador' : 'Admin',
          lastName: 'TOROX',
          role,
          status: UserStatus.ACTIVE,
        }),
      );
      this.logger.warn(`Usuario ${email} creado con rol ${role}.`);
    } catch (error: any) {
      this.logger.error(`No se pudo crear el usuario inicial (${prefix}): ${error?.message}`);
    }
  }
}
