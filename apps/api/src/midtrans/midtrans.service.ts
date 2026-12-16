import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type SnapCreateResult = {
  token: string;
  redirect_url: string;
};

export type MidtransStatus = {
  order_id: string;
  transaction_status: string;
  fraud_status?: string;
  status_code: string;
  gross_amount: string;
  transaction_id?: string;
  payment_type?: string;
  signature_key?: string;
};

@Injectable()
export class MidtransService {
  private readonly logger = new Logger(MidtransService.name);

  constructor(private readonly config: ConfigService) {}

  isConfigured(): boolean {
    return Boolean(this.serverKey() && this.clientKey());
  }

  clientKey(): string {
    return this.config.get<string>('MIDTRANS_CLIENT_KEY')?.trim() || '';
  }

  private serverKey(): string {
    return this.config.get<string>('MIDTRANS_SERVER_KEY')?.trim() || '';
  }

  private isProduction(): boolean {
    return this.config.get<string>('MIDTRANS_IS_PRODUCTION') === 'true';
  }

  private snapBase(): string {
    return this.isProduction()
      ? 'https://app.midtrans.com'
      : 'https://app.sandbox.midtrans.com';
  }

  private apiBase(): string {
    return this.isProduction()
      ? 'https://api.midtrans.com'
      : 'https://api.sandbox.midtrans.com';
  }

  private authHeader(): string {
    return `Basic ${Buffer.from(`${this.serverKey()}:`).toString('base64')}`;
  }

  async createSnapTransaction(input: {
    orderId: string;
    grossAmount: number;
    customerName: string;
    phone: string;
    itemName: string;
    itemQty: number;
    finishUrl: string;
  }): Promise<SnapCreateResult> {
    if (!this.isConfigured()) {
      throw new BadRequestException('Midtrans belum dikonfigurasi');
    }

    const amount = Math.round(Number(input.grossAmount));
    const qty = Math.max(1, Math.round(input.itemQty));
    if (!Number.isFinite(amount) || amount < 1000) {
      throw new BadRequestException(
        'Nominal pembayaran tidak valid (min Rp1.000)',
      );
    }

    const unit = Math.floor(amount / qty);
    const remainder = amount - unit * qty;
    const itemDetails: Array<{
      id: string;
      price: number;
      quantity: number;
      name: string;
    }> = [
      {
        id: 'washoe-service',
        price: unit,
        quantity: qty,
        name: input.itemName.slice(0, 50),
      },
    ];
    if (remainder !== 0) {
      itemDetails.push({
        id: 'washoe-adjust',
        price: remainder,
        quantity: 1,
        name: 'Penyesuaian',
      });
    }

    const body = {
      transaction_details: {
        order_id: input.orderId,
        gross_amount: amount,
      },
      item_details: itemDetails,
      customer_details: {
        first_name: input.customerName.slice(0, 50),
        phone: input.phone.slice(0, 20),
      },
      callbacks: {
        finish: input.finishUrl,
      },
    };

    const res = await fetch(`${this.snapBase()}/snap/v1/transactions`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: this.authHeader(),
      },
      body: JSON.stringify(body),
    });

    const json = (await res.json()) as SnapCreateResult & {
      error_messages?: string[];
    };
    if (!res.ok) {
      this.logger.warn(`Snap create failed (${res.status}): ${JSON.stringify(json)}`);
      if (res.status === 401) {
        throw new BadRequestException(
          'Midtrans Unauthorized — cek MIDTRANS_SERVER_KEY sandbox di apps/api/.env',
        );
      }
      throw new BadRequestException(
        json.error_messages?.join(', ') ||
          (json as { error?: string }).error ||
          'Gagal membuat transaksi Midtrans',
      );
    }
    return { token: json.token, redirect_url: json.redirect_url };
  }

  async getStatus(orderId: string): Promise<MidtransStatus> {
    const res = await fetch(
      `${this.apiBase()}/v2/${encodeURIComponent(orderId)}/status`,
      {
        headers: {
          Accept: 'application/json',
          Authorization: this.authHeader(),
        },
      },
    );
    const json = (await res.json()) as MidtransStatus & {
      status_message?: string;
    };
    if (!res.ok) {
      throw new BadRequestException(
        json.status_message || 'Gagal cek status Midtrans',
      );
    }
    return json;
  }

  mapPaymentStatus(tx: Pick<MidtransStatus, 'transaction_status' | 'fraud_status'>): {
    payment_status: 'pending' | 'paid' | 'failed' | 'expire' | 'cancelled';
  } {
    const st = tx.transaction_status;
    if (st === 'capture') {
      if (tx.fraud_status === 'challenge') return { payment_status: 'pending' };
      return { payment_status: 'paid' };
    }
    if (st === 'settlement') return { payment_status: 'paid' };
    if (st === 'pending') return { payment_status: 'pending' };
    if (st === 'deny' || st === 'failure') return { payment_status: 'failed' };
    if (st === 'expire') return { payment_status: 'expire' };
    if (st === 'cancel') return { payment_status: 'cancelled' };
    return { payment_status: 'pending' };
  }
}
