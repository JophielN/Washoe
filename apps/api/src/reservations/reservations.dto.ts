import { IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateReservationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  customer_name!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(20)
  phone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  area?: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  address?: string;

  @IsUUID()
  service_id!: string;

  @IsOptional()
  @IsDateString()
  preferred_date?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  preferred_slot?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  shoe_count!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class UpdateReservationStatusDto {
  @IsIn(['pending', 'confirmed', 'picked_up', 'cancelled', 'completed'])
  status!: 'pending' | 'confirmed' | 'picked_up' | 'cancelled' | 'completed';
}
