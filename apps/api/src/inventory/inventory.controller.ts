import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import {
  AdjustStockDto,
  ConsumeStockDto,
  CreateOpnameDto,
  ReceiveStockDto,
} from './inventory.dto.js';
import { InventoryService } from './inventory.service.js';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Post('receive')
  @Roles('owner', 'admin')
  receive(@CurrentUser() user: AuthUser, @Body() body: ReceiveStockDto) {
    return this.inventoryService.receive(user, body);
  }

  @Post('adjust')
  @Roles('owner', 'admin')
  adjust(@CurrentUser() user: AuthUser, @Body() body: AdjustStockDto) {
    return this.inventoryService.adjust(user, body);
  }

  @Post('consume')
  @Roles('owner', 'admin')
  consume(@CurrentUser() user: AuthUser, @Body() body: ConsumeStockDto) {
    return this.inventoryService.consume(user, body);
  }

  @Post('opname')
  @Roles('owner', 'admin')
  createOpname(@CurrentUser() user: AuthUser, @Body() body: CreateOpnameDto) {
    return this.inventoryService.createOpname(user, body);
  }

  @Get('opname')
  @Roles('owner', 'admin')
  listOpnames() {
    return this.inventoryService.listOpnames();
  }

  @Get('opname/:id')
  @Roles('owner', 'admin')
  getOpname(@Param('id') id: string) {
    return this.inventoryService.getOpname(id);
  }

  @Get('stock-card')
  @Roles('owner', 'admin')
  stockCard(@Query('product_id') productId?: string) {
    if (productId) {
      return this.inventoryService.getProductMovements(productId);
    }
    return this.inventoryService.stockCard();
  }
}
