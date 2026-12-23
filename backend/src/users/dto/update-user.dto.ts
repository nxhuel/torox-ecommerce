import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto';

/**
 * Sin `role`: este DTO lo usa también PATCH /users/me, y con el rol adentro
 * cualquier cliente podía hacerse administrador. El rol se cambia únicamente
 * con PATCH /users/:id/role (sólo administradores y
 * desarrolladores).
 */
export class UpdateUserDto extends PartialType(OmitType(CreateUserDto, ['role'] as const)) {}
