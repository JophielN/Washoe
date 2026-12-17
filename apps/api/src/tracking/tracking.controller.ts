import {
  Controller,
  Get,
  Param,
  Query,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import { TrackingService } from './tracking.service.js';

@Controller()
export class TrackingController {
  constructor(private readonly tracking: TrackingService) {}

  @Get('customer/history')
  @Roles('customer')
  myHistory(@CurrentUser() user: AuthUser) {
    return this.tracking.myHistory(user.id);
  }

  @Get('tracking')
  @Roles('owner', 'admin', 'kasir')
  search(@Query('search') search?: string) {
    return this.tracking.search(search);
  }

  @Get('bookings')
  @Roles('owner', 'admin', 'kasir')
  bookings() {
    return this.tracking.bookings();
  }

  @Get('customers/:id/history')
  @Roles('owner', 'admin', 'kasir')
  customerHistory(@Param('id') id: string) {
    return this.tracking.customerHistory(id);
  }
}
