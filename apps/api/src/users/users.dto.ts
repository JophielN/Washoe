import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @MinLength(2)
  full_name!: string;

  @IsIn(['owner', 'admin', 'kasir', 'washer'])
  role!: 'owner' | 'admin' | 'kasir' | 'washer';
}

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  full_name?: string;

  @IsOptional()
  @IsIn(['owner', 'admin', 'kasir', 'washer'])
  role?: 'owner' | 'admin' | 'kasir' | 'washer';

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  /** Reset kata sandi oleh owner/admin (opsional) */
  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;
}
