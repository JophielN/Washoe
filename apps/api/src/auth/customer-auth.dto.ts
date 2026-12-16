import {
  IsEmail,
  IsString,
  Matches,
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
  @Matches(/^0[0-9]{9,14}$/, {
    message: 'phone must be Indonesian mobile format (08…)',
  })
  phone!: string;
}
