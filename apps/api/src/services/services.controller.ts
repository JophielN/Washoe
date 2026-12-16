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
import { Roles } from '../auth/roles.decorator.js';
import { CreateServiceDto, UpdateServiceDto } from './services.dto.js';
import { ServicesService } from './services.service.js';

@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get()
  @Roles('owner', 'admin', 'kasir', 'washer')
  findAll(@Query('active') active?: string) {
    return this.servicesService.findAll(active === 'true');
  }

  @Get(':id')
  @Roles('owner', 'admin', 'kasir')
  findOne(@Param('id') id: string) {
    return this.servicesService.findOne(id);
  }

  @Post()
  @Roles('owner', 'admin')
  create(@Body() body: CreateServiceDto) {
    return this.servicesService.create(body);
  }

  @Patch(':id')
  @Roles('owner', 'admin')
  update(@Param('id') id: string, @Body() body: UpdateServiceDto) {
    return this.servicesService.update(id, body);
  }

  @Delete(':id')
  @Roles('owner', 'admin')
  remove(@Param('id') id: string) {
    return this.servicesService.remove(id);
  }
}
