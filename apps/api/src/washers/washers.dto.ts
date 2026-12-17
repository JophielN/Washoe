import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateWasherDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  full_name!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}

export class UpdateWasherDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  full_name?: string;

  /** Kata sandi baru (opsional) */
  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;
}
