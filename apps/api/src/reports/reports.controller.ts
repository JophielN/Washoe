import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Roles } from '../auth/roles.decorator.js';
import { ReportsService } from './reports.service.js';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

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

  @Get('stock')
  @Roles('owner', 'admin')
  stock() {
    return this.reportsService.stock();
  }

  @Get('sales/export')
  @Roles('owner', 'admin')
  async exportSales(
    @Res() res: Response,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const report = await this.reportsService.sales(from, to);
    const header = 'order_number,customer,total,paid,status,created_at';
    const lines = report.rows.map((row) => {
      const customer = (row.customers?.full_name ?? 'Walk-in').replace(
        /"/g,
        '""',
      );
      return [
        row.order_number,
        `"${customer}"`,
        Number(row.total_amount),
        Number(row.paid_amount),
        row.payment_status,
        row.created_at.toISOString(),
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
