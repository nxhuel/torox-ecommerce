import { IsDateString, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';
import { MovementCategory } from '../entities/finance-movement.entity';

export class CreateExpenseDto {
  @IsEnum(MovementCategory)
  category: MovementCategory;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive({ message: 'El monto tiene que ser mayor a cero' })
  amount: number;

  @IsOptional()
  @IsDateString({}, { message: 'Fecha inválida' })
  date?: string;
}