import { PartialType } from '@nestjs/mapped-types';
import {
  IsIn,
  IsNumber,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const EXPENSE_CATEGORIES = [
  'bahan',
  'gaji',
  'sewa',
  'listrik_air',
  'transport',
  'peralatan',
  'promosi',
  'lainnya',
] as const;

export class CreateExpenseDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  expense_date!: string;

  @IsIn(EXPENSE_CATEGORIES)
  category!: (typeof EXPENSE_CATEGORIES)[number];

  @IsString()
  @MinLength(2)
  @MaxLength(200)
  description!: string;

  @IsNumber()
  @Min(1)
  @Max(9_999_999_999)
  amount!: number;
}

export class UpdateExpenseDto extends PartialType(CreateExpenseDto) {}
