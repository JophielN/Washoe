import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  Prisma,
  reservation_status,
  reservations,
} from '../generated/prisma/client.js';
import { MidtransService } from '../midtrans/midtrans.service.js';
import { db } from '../prisma/db-error.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateReservationDto } from './reservations.dto.js';

/** Kolom `date` dikirim sebagai 'YYYY-MM-DD' seperti versi Supabase. */
function serialize<T extends reservations>(row: T) {
  return {
    ...row,
    preferred_date: row.preferred_date
      ? row.preferred_date.toISOString().slice(0, 10)
      : null,
  };
}

@Injectable()
export class ReservationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly midtrans: MidtransService,
    private readonly config: ConfigService,
  ) {}

  private get db() {
    return this.prisma.client;
  }

  private frontendUrl() {
    return (
      this.config.get<string>('FRONTEND_URL')?.replace(/\/$/, '') ||
      'http://localhost:3000'
    );
  }

  async catalog() {
    return db(
      this.db.services.findMany({
        where: { is_active: true },
        select: {
          id: true,
          name: true,
          description: true,
          price: true,
          estimated_minutes: true,
        },
        orderBy: { price: 'asc' },
      }),
      'Gagal memuat jasa',
    );
  }

  paymentConfig() {
    const isProduction =
      this.config.get<string>('MIDTRANS_IS_PRODUCTION') === 'true';
    return {
      enabled: this.midtrans.isConfigured(),
      clientKey: this.midtrans.clientKey(),
      isProduction,
      snapJsUrl: isProduction
        ? 'https://app.midtrans.com/snap/snap.js'
        : 'https://app.sandbox.midtrans.com/snap/snap.js',
    };
  }

  private async nextCode() {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const prefix = `RSV-${yy}${mm}-`;
    const last = await db(
      this.db.reservations.findFirst({
        where: { code: { startsWith: prefix } },
        select: { code: true },
        orderBy: { code: 'desc' },
      }),
      'Gagal membuat kode reservasi',
    );
    const n = last ? Number(last.code.slice(prefix.length)) + 1 : 1;
    return `${prefix}${String(n).padStart(4, '0')}`;
  }

  private async ensureCustomer(name: string, phone: string) {
    const normalized = phone.trim();
    const customer = await db(
      this.db.customers.upsert({
        where: { phone: normalized },
        update: {},
        create: {
          phone: normalized,
          full_name: name.trim(),
          notes: 'Dari reservasi pickup',
        },
        select: { id: true },
      }),
      'Gagal menyimpan pelanggan',
    );
    return customer.id;
  }

  /**
   * Reservasi dari akun selalu menempel ke akun itu, walaupun nomor HP yang
   * dipakai berbeda. Alamat pertama disimpan sebagai alamat utama.
   */
  private async accountCustomer(userId: string, dto: CreateReservationDto) {
    const customer = await db(
      this.db.customers.findUnique({
        where: { user_id: userId },
        select: { id: true, address: true },
      }),
      'Gagal memuat pelanggan',
    );
    if (!customer) return this.ensureCustomer(dto.customer_name, dto.phone);
    if (!customer.address && dto.address?.trim()) {
      await db(
        this.db.customers.update({
          where: { id: customer.id },
          data: {
            address: dto.address.trim(),
            area: dto.area?.trim() || null,
          },
        }),
        'Gagal menyimpan alamat',
      );
    }
    return customer.id;
  }

  async create(dto: CreateReservationDto, userId?: string) {
    const service = await db(
      this.db.services.findUnique({
        where: { id: dto.service_id },
        select: { id: true, name: true, price: true, is_active: true },
      }),
      'Gagal memuat jasa',
    );
    if (!service || !service.is_active) {
      throw new BadRequestException('Jasa tidak tersedia');
    }

    const customerId = userId
      ? await this.accountCustomer(userId, dto)
      : await this.ensureCustomer(dto.customer_name, dto.phone);
    const code = await this.nextCode();
    const shoeCount = dto.shoe_count;
    const paymentAmount = Math.round(Number(service.price) * shoeCount);

    let row = await db(
      this.db.reservations.create({
        data: {
          code,
          customer_name: dto.customer_name.trim(),
          phone: dto.phone.trim(),
          area: dto.area?.trim() || null,
          address: dto.address?.trim() || null,
          service_id: service.id,
          service_name: service.name,
          service_price: service.price,
          preferred_date: dto.preferred_date
            ? new Date(dto.preferred_date)
            : null,
          preferred_slot: dto.preferred_slot?.trim() || null,
          shoe_count: shoeCount,
          notes: dto.notes?.trim() || null,
          status: 'pending',
          customer_id: customerId,
          payment_status: 'unpaid',
          payment_amount: paymentAmount,
          midtrans_order_id: code,
        },
      }),
      'Gagal menyimpan reservasi',
    );

    let snap_token: string | null = null;
    let redirect_url: string | null = null;
    let payment_error: string | null = null;
    const pay = this.paymentConfig();

    if (pay.enabled) {
      try {
        const snap = await this.midtrans.createSnapTransaction({
          orderId: code,
          grossAmount: paymentAmount,
          customerName: dto.customer_name.trim(),
          phone: dto.phone.trim(),
          itemName: `${service.name} (${shoeCount} pasang)`,
          itemQty: shoeCount,
          finishUrl: `${this.frontendUrl()}/pesan?paid=${encodeURIComponent(code)}`,
        });
        snap_token = snap.token;
        redirect_url = snap.redirect_url;
        row = await this.db.reservations.update({
          where: { id: row.id },
          data: { payment_status: 'pending' },
        });
      } catch (err) {
        // Hanya pesan yang memang ditulis untuk pengguna
        payment_error =
          err instanceof BadRequestException
            ? err.message
            : 'Pembayaran online belum bisa dibuka. Coba lagi sebentar lagi.';
      }
    }

    return {
      ...serialize(row),
      snap_token,
      redirect_url,
      client_key: pay.clientKey,
      snap_js_url: pay.snapJsUrl,
      payment_enabled: pay.enabled,
      payment_error,
    };
  }

  async createPayment(id: string) {
    const row = await db(
      this.db.reservations.findUnique({ where: { id } }),
      'Gagal memuat reservasi',
    );
    if (!row) throw new NotFoundException('Reservasi tidak ditemukan');
    if (row.payment_status === 'paid') {
      throw new BadRequestException('Reservasi sudah dibayar');
    }

    const amount = Math.round(
      Number(row.payment_amount ?? Number(row.service_price) * row.shoe_count),
    );
    // order_id baru jika Snap sebelumnya sudah kedaluwarsa
    const orderId = `${row.code}-${Date.now().toString(36)}`;
    const snap = await this.midtrans.createSnapTransaction({
      orderId,
      grossAmount: amount,
      customerName: row.customer_name,
      phone: row.phone,
      itemName: `${row.service_name} (${row.shoe_count} pasang)`,
      itemQty: row.shoe_count,
      finishUrl: `${this.frontendUrl()}/pesan?paid=${encodeURIComponent(row.code)}`,
    });

    const updated = await db(
      this.db.reservations.update({
        where: { id },
        data: {
          midtrans_order_id: orderId,
          payment_status: 'pending',
          payment_amount: amount,
        },
      }),
      'Gagal menyimpan pembayaran reservasi',
    );

    const pay = this.paymentConfig();
    return {
      ...serialize(updated),
      snap_token: snap.token,
      redirect_url: snap.redirect_url,
      client_key: pay.clientKey,
      snap_js_url: pay.snapJsUrl,
      payment_enabled: pay.enabled,
    };
  }

  async syncPaymentByCode(code: string) {
    const row = await db(
      this.db.reservations.findUnique({ where: { code } }),
      'Gagal memuat reservasi',
    );
    if (!row) throw new NotFoundException('Reservasi tidak ditemukan');

    const orderId = row.midtrans_order_id || row.code;
    const tx = await this.midtrans.getStatus(orderId);
    return this.applyMidtransStatus(row.id, tx);
  }

  async handleNotification(payload: {
    order_id: string;
    transaction_status: string;
    fraud_status?: string;
    status_code: string;
    gross_amount: string;
    transaction_id?: string;
  }) {
    const orderId = payload.order_id;
    // Cari berdasarkan midtrans_order_id; jika tidak ada, potong sufiks RSV-YYMM-####-xxx
    let reservation = await db(
      this.db.reservations.findFirst({ where: { midtrans_order_id: orderId } }),
      'Gagal mencari reservasi',
    );
    if (!reservation) {
      const baseCode = orderId.split('-').slice(0, 3).join('-');
      reservation = await db(
        this.db.reservations.findUnique({ where: { code: baseCode } }),
        'Gagal mencari reservasi',
      );
    }
    if (!reservation) {
      throw new NotFoundException('Reservasi tidak ditemukan');
    }

    // Status selalu dicek ulang langsung ke Midtrans, bukan dari isi notifikasi
    const tx = await this.midtrans.getStatus(orderId);
    return this.applyMidtransStatus(reservation.id, tx);
  }

  private async applyMidtransStatus(
    reservationId: string,
    tx: {
      order_id: string;
      transaction_status: string;
      fraud_status?: string;
      transaction_id?: string;
    },
  ) {
    const mapped = this.midtrans.mapPaymentStatus(tx);
    const patch: Prisma.reservationsUpdateInput = {
      payment_status: mapped.payment_status,
      midtrans_transaction_id: tx.transaction_id || null,
      midtrans_order_id: tx.order_id,
    };
    if (mapped.payment_status === 'paid') {
      patch.paid_at = new Date();
      patch.status = 'confirmed';
    }

    const updated = await db(
      this.db.reservations.update({ where: { id: reservationId }, data: patch }),
      'Gagal menyimpan status pembayaran',
    );
    return serialize(updated);
  }

  async findAll(status?: string) {
    const rows = await db(
      this.db.reservations.findMany({
        where: status ? { status: status as reservation_status } : {},
        include: { orders: { select: { id: true, order_number: true } } },
        orderBy: { created_at: 'desc' },
        take: 200,
      }),
      'Gagal memuat reservasi',
    );
    return rows.map(serialize);
  }

  async findOne(id: string) {
    const row = await db(
      this.db.reservations.findUnique({
        where: { id },
        include: {
          orders: { select: { id: true, order_number: true } },
          customers: { select: { id: true, full_name: true, phone: true } },
        },
      }),
      'Gagal memuat reservasi',
    );
    if (!row) throw new NotFoundException('Reservasi tidak ditemukan');
    return serialize(row);
  }

  async updateStatus(id: string, status: reservation_status) {
    const existing = await db(
      this.db.reservations.findUnique({ where: { id }, select: { id: true } }),
      'Gagal menyimpan reservasi',
    );
    if (!existing) throw new NotFoundException('Reservasi tidak ditemukan');

    const updated = await db(
      this.db.reservations.update({ where: { id }, data: { status } }),
      'Gagal menyimpan reservasi',
    );
    return serialize(updated);
  }
}
