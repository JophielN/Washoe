import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
  ArrayMinSize,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ShoeInputDto {
  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  @IsString()
  condition_notes?: string;
}

export class OrderItemInputDto {
  @IsIn(['service', 'product'])
  item_type!: 'service' | 'product';

  @IsOptional()
  @IsUUID()
  service_id?: string;

  @IsOptional()
  @IsUUID()
  product_id?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber()
  @Min(1)
  quantity!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  unit_price?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ShoeInputDto)
  shoes?: ShoeInputDto[];
}

export class CreateOrderDto {
  @IsOptional()
  @IsUUID()
  customer_id?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discount_amount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  payment_amount?: number;

  @IsOptional()
  @IsIn(['cash', 'qris', 'transfer', 'debit'])
  payment_method?: 'cash' | 'qris' | 'transfer' | 'debit';

  @IsOptional()
  @IsString()
  payment_reference?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];
}

export class AddPaymentDto {
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @IsIn(['cash', 'qris', 'transfer', 'debit'])
  method!: 'cash' | 'qris' | 'transfer' | 'debit';

  @IsOptional()
  @IsString()
  reference_code?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateShoeStatusDto {
  @IsIn(['queued', 'washing', 'finishing', 'ready', 'picked_up', 'cancelled'])
  status!: 'queued' | 'washing' | 'finishing' | 'ready' | 'picked_up' | 'cancelled';
}

export class PickupOrderDto {
  @IsOptional()
  @IsIn(['cash', 'qris', 'transfer', 'debit'])
  payment_method?: 'cash' | 'qris' | 'transfer' | 'debit';

  @IsOptional()
  @IsString()
  reference_code?: string;

  @IsOptional()
  @IsBoolean()
  pay_remaining?: boolean;
}

export class CancelOrderDto {
  @IsString()
  reason!: string;
}
