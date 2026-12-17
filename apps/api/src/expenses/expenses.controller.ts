import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import { CreateExpenseDto, UpdateExpenseDto } from './expenses.dto.js';
import { ExpensesService } from './expenses.service.js';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get()
  @Roles('owner', 'admin')
  findAll(@Query('from') from?: string, @Query('to') to?: string) {
    return this.expenses.findAll(from, to);
  }

  @Post()
  @Roles('owner', 'admin')
  create(@CurrentUser() user: AuthUser, @Body() body: CreateExpenseDto) {
    return this.expenses.create(user.id, body);
  }

  @Patch(':id')
  @Roles('owner', 'admin')
  update(@Param('id') id: string, @Body() body: UpdateExpenseDto) {
    return this.expenses.update(id, body);
  }

  @Delete(':id')
  @Roles('owner', 'admin')
  remove(@Param('id') id: string) {
    return this.expenses.remove(id);
  }
}
