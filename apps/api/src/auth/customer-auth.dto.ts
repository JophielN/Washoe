import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterCustomerDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @MinLength(2)
  full_name!: string;

  @IsString()
  @Matches(/^08[0-9]{8,13}$/)
  phone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  area?: string;
}

/** Alamat utama yang dipakai isi otomatis di form reservasi. */
export class UpdateMyAddressDto {
  @IsString()
  @MaxLength(240)
  address!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  area?: string;
}
