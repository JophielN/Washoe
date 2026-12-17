import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import bcrypt from 'bcryptjs';
import { jwtVerify, SignJWT } from 'jose';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser, UserRole } from './auth.types.js';

const BCRYPT_ROUNDS = 10;
const ISSUER = 'washoe-api';

export type LoginResult = {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  user: AuthUser;
};

/** "7d", "12h", "30m", "3600" → detik */
function parseDuration(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const match = /^(\d+)\s*([smhd]?)$/i.exec(value.trim());
  if (!match) return fallback;
  const n = Number(match[1]);
  const unit = (match[2] || 's').toLowerCase();
  const mult = { s: 1, m: 60, h: 3600, d: 86400 }[unit] ?? 1;
  return n * mult;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly secret: Uint8Array;
  private readonly expiresIn: number;
  private dummyHash: string | undefined;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    const secret = config.get<string>('JWT_SECRET');
    if (!secret || secret.length < 32) {
      throw new Error(
        'JWT_SECRET belum diisi (minimal 32 karakter) di apps/api/.env',
      );
    }
    this.secret = new TextEncoder().encode(secret);
    this.expiresIn = parseDuration(
      config.get<string>('JWT_EXPIRES_IN'),
      7 * 86400,
    );
  }

  hashPassword(password: string) {
    return bcrypt.hash(password, BCRYPT_ROUNDS);
  }

  private toAuthUser(profile: {
    id: string;
    email: string;
    full_name: string;
    role: string;
    is_active: boolean;
  }): AuthUser {
    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role as UserRole,
      isActive: profile.is_active,
    };
  }

  async issueToken(user: AuthUser): Promise<LoginResult> {
    const access_token = await new SignJWT({ role: user.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuer(ISSUER)
      .setIssuedAt()
      .setExpirationTime(`${this.expiresIn}s`)
      .sign(this.secret);

    return {
      access_token,
      token_type: 'Bearer',
      expires_in: this.expiresIn,
      user,
    };
  }

  async login(email: string, password: string): Promise<LoginResult> {
    const profile = await db(
      this.prisma.client.profiles.findUnique({
        where: { email: email.trim().toLowerCase() },
        omit: { password_hash: false },
      }),
      'Gagal login',
    );

    // Pesan sama untuk email/password salah, supaya email tidak bisa ditebak
    const invalid = new UnauthorizedException('Email atau kata sandi salah');
    if (!profile) {
      // tetap jalankan bcrypt supaya waktu respons tidak membocorkan email
      this.dummyHash ??= await bcrypt.hash('washoe-dummy', BCRYPT_ROUNDS);
      await bcrypt.compare(password, this.dummyHash);
      throw invalid;
    }
    const ok = await bcrypt.compare(password, profile.password_hash);
    if (!ok) throw invalid;
    if (!profile.is_active) {
      throw new UnauthorizedException('Akun tidak aktif');
    }

    return this.issueToken(this.toAuthUser(profile));
  }

  /** Dipakai AuthGuard: verifikasi token lalu ambil profil terbaru dari DB. */
  async verifyToken(token: string): Promise<AuthUser> {
    let userId: string | undefined;
    try {
      const { payload } = await jwtVerify(token, this.secret, {
        issuer: ISSUER,
        algorithms: ['HS256'],
      });
      userId = payload.sub;
    } catch {
      throw new UnauthorizedException('Sesi Anda sudah berakhir. Silakan masuk lagi.');
    }
    if (!userId) throw new UnauthorizedException('Sesi Anda sudah berakhir. Silakan masuk lagi.');

    const profile = await this.prisma.client.profiles.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        full_name: true,
        role: true,
        is_active: true,
      },
    });
    if (!profile) throw new UnauthorizedException('Akun tidak ditemukan');
    if (!profile.is_active) {
      throw new UnauthorizedException('Akun tidak aktif. Hubungi admin toko.');
    }
    return this.toAuthUser(profile);
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const profile = await this.prisma.client.profiles.findUnique({
      where: { id: userId },
      select: { password_hash: true },
    });
    if (!profile) throw new UnauthorizedException('Akun tidak ditemukan');

    const ok = await bcrypt.compare(currentPassword, profile.password_hash);
    if (!ok) throw new BadRequestException('Kata sandi lama salah');

    await db(
      this.prisma.client.profiles.update({
        where: { id: userId },
        data: { password_hash: await this.hashPassword(newPassword) },
        select: { id: true },
      }),
      'Gagal mengubah kata sandi',
    );
    this.logger.log(`Kata sandi diubah untuk user ${userId}`);
    return { success: true };
  }
}
