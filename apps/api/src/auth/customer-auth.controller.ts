import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { CurrentUser } from './current-user.decorator.js';
import { Public } from './public.decorator.js';
import { Roles } from './roles.decorator.js';
import type { AuthUser } from './auth.types.js';
import { RegisterCustomerDto, UpdateMyAddressDto } from './customer-auth.dto.js';
import { CustomerAuthService } from './customer-auth.service.js';

@Controller()
export class CustomerAuthController {
  constructor(private readonly customerAuth: CustomerAuthService) {}

  @Public()
  @Post('auth/customer/register')
  register(@Body() dto: RegisterCustomerDto) {
    return this.customerAuth.register(dto);
  }

  @Roles('customer')
  @Get('customer/me')
  me(@CurrentUser() user: AuthUser) {
    return this.customerAuth.me(user.id);
  }

  @Roles('customer')
  @Patch('customer/me/address')
  updateAddress(@CurrentUser() user: AuthUser, @Body() dto: UpdateMyAddressDto) {
    return this.customerAuth.updateAddress(user.id, dto);
  }
}
