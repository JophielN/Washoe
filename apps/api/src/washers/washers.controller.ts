import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Roles } from '../auth/roles.decorator.js';
import { CreateWasherDto, UpdateWasherDto } from './washers.dto.js';
import { WashersService } from './washers.service.js';

@Controller('washers')
export class WashersController {
  constructor(private readonly washers: WashersService) {}

  @Get()
  @Roles('owner', 'admin')
  findAll() {
    return this.washers.findAll();
  }

  @Post()
  @Roles('owner', 'admin')
  create(@Body() body: CreateWasherDto) {
    return this.washers.create(body);
  }

  @Patch(':id')
  @Roles('owner', 'admin')
  update(@Param('id') id: string, @Body() body: UpdateWasherDto) {
    return this.washers.update(id, body);
  }

  @Delete(':id')
  @Roles('owner', 'admin')
  remove(@Param('id') id: string) {
    return this.washers.remove(id);
  }
}
