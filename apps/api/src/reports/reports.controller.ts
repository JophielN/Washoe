import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Roles } from '../auth/roles.decorator.js';
import { FinanceService } from './finance.service.js';
import { ReportsService } from './reports.service.js';

const STATUS_LABEL: Record<string, string> = {
  unpaid: 'Belum lunas',
  partial: 'Sebagian',
  paid: 'Lunas',
};

@Controller('reports')
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly financeService: FinanceService,
  ) {}

  /** Omzet, pengeluaran, dan keuntungan. from/to: YYYY-MM-DD. */
  @Get('finance')
  @Roles('owner', 'admin')
  finance(@Query('from') from?: string, @Query('to') to?: string) {
    return this.financeService.finance(from, to);
  }

  @Get('sales')
  @Roles('owner', 'admin')
  sales(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reportsService.sales(from, to);
  }

  @Get('bestsellers')
  @Roles('owner', 'admin')
  bestsellers(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reportsService.bestsellers(from, to);
  }

  @Get('sales/export')
  @Roles('owner', 'admin')
  async exportSales(
    @Res() res: Response,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const report = await this.reportsService.sales(from, to, null);
    const header = 'No pesanan,Pelanggan,Total,Dibayar,Status,Waktu';
    const lines = report.rows.map((row) => {
      const customer = (row.customers?.full_name ?? 'Pelanggan umum').replace(
        /"/g,
        '""',
      );
      return [
        row.order_number,
        `"${customer}"`,
        Number(row.total_amount),
        Number(row.paid_amount),
        STATUS_LABEL[row.payment_status] ?? row.payment_status,
        row.created_at.toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' }),
      ].join(',');
    });
    const csv = [header, ...lines].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="washoe-sales.csv"',
    );
    res.send(csv);
  }
}
