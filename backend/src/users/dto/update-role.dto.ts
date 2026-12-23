import { IsEnum } from 'class-validator';
import { UserRole } from '../entities/user.entity';

export class UpdateRoleDto {
  @IsEnum(UserRole, { message: 'Rol inválido' })
  role: UserRole;
}
