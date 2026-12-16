import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Public } from '../auth/public.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import {
  AddPaymentDto,
  CancelOrderDto,
  CreateOrderDto,
  PickupOrderDto,
  UpdateShoeStatusDto,
} from './orders.dto.js';
import { OrdersService } from './orders.service.js';

@Controller()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('orders')
  @Roles('owner', 'admin', 'kasir')
  create(@CurrentUser() user: AuthUser, @Body() body: CreateOrderDto) {
    return this.ordersService.create(user, body);
  }

  @Get('orders')
  @Roles('owner', 'admin', 'kasir', 'washer')
  findAll(
    @Query('search') search?: string,
    @Query('payment_status') payment_status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.ordersService.findAll({ search, payment_status, from, to });
  }

  @Get('orders/:id')
  @Roles('owner', 'admin', 'kasir', 'washer')
  findOne(@Param('id') id: string) {
    return this.ordersService.findOne(id);
  }

  @Post('orders/:id/payments')
  @Roles('owner', 'admin', 'kasir')
  addPayment(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() body: AddPaymentDto,
  ) {
    return this.ordersService.addPayment(id, user, body);
  }

  @Post('orders/:id/pickup')
  @Roles('owner', 'admin', 'kasir')
  pickup(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() body: PickupOrderDto,
  ) {
    return this.ordersService.pickup(id, user, body);
  }

  @Post('orders/:id/cancel')
  @Roles('owner', 'admin', 'kasir')
  cancel(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() body: CancelOrderDto,
  ) {
    return this.ordersService.cancel(id, user, body.reason);
  }

  @Get('queue')
  @Roles('owner', 'admin', 'kasir', 'washer')
  queue(@Query('status') status?: string) {
    return this.ordersService.listQueue(status);
  }

  @Patch('shoes/:id/status')
  @Roles('owner', 'admin', 'washer', 'kasir')
  updateShoe(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() body: UpdateShoeStatusDto,
  ) {
    return this.ordersService.updateShoeStatus(id, user, body);
  }

  @Get('tags/:tag')
  @Roles('owner', 'admin', 'kasir', 'washer')
  findByTag(@Param('tag') tag: string) {
    return this.ordersService.findByTag(tag);
  }

  @Public()
  @Get('track')
  track(@Query('tag') tag?: string, @Query('phone') phone?: string) {
    return this.ordersService.trackPublic({ tag, phone });
  }
}
