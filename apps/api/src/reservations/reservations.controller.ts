import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Public } from '../auth/public.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import {
  CreateReservationDto,
  UpdateReservationStatusDto,
} from './reservations.dto.js';
import { ReservationsService } from './reservations.service.js';

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Public()
  @Get('catalog')
  catalog() {
    return this.reservationsService.catalog();
  }

  @Public()
  @Get('payment-config')
  paymentConfig() {
    return this.reservationsService.paymentConfig();
  }

  @Public()
  @Post()
  create(@Body() body: CreateReservationDto) {
    return this.reservationsService.create(body);
  }

  /** Midtrans payment notification (set URL in Midtrans dashboard). */
  @Public()
  @Post('midtrans/notification')
  notification(@Body() body: Record<string, string>) {
    return this.reservationsService.handleNotification({
      order_id: body.order_id,
      transaction_status: body.transaction_status,
      fraud_status: body.fraud_status,
      status_code: body.status_code,
      gross_amount: body.gross_amount,
      transaction_id: body.transaction_id,
    });
  }

  @Public()
  @Post('sync/:code')
  syncPayment(@Param('code') code: string) {
    return this.reservationsService.syncPaymentByCode(code);
  }

  @Public()
  @Post(':id/pay')
  createPayment(@Param('id') id: string) {
    return this.reservationsService.createPayment(id);
  }

  @Get()
  @Roles('owner', 'admin', 'kasir')
  findAll(@Query('status') status?: string) {
    return this.reservationsService.findAll(status);
  }

  @Patch(':id/status')
  @Roles('owner', 'admin', 'kasir')
  updateStatus(
    @Param('id') id: string,
    @Body() body: UpdateReservationStatusDto,
  ) {
    return this.reservationsService.updateStatus(id, body.status);
  }
}
