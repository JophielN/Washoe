import { IsEmail, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class StationActionDto {
  @IsUUID()
  worker_id!: string;
}

export class StationCreateWorkerDto {
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  full_name!: string;

  /** Email asli karyawan (mis. Gmail-nya). Kosong = dibuat otomatis @washoe.local. */
  @IsOptional()
  @IsEmail()
  @MaxLength(120)
  email?: string;
}
