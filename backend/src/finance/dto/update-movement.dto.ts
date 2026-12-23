import { PartialType } from '@nestjs/mapped-types';
import { CreateExpenseDto } from './create-expense.dto';

/** El tipo (ingreso o gasto) no se cambia: se borra y se carga de nuevo. */
export class UpdateMovementDto extends PartialType(CreateExpenseDto) {}
