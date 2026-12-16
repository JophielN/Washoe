import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Public } from '../auth/public.decorator.js';
import { StationActionDto, StationCreateWorkerDto } from './station.dto.js';
import { StationKeyGuard } from './station.guard.js';
import { StationService } from './station.service.js';

/**
 * API untuk stasiun kamera FaceDetection. Tidak memakai JWT pengguna
 * (@Public), tetapi dijaga kunci stasiun lewat StationKeyGuard.
 */
@Public()
@UseGuards(StationKeyGuard)
@Controller('station')
export class StationController {
  constructor(private readonly station: StationService) {}

  @Get('workers')
  workers() {
    return this.station.workers();
  }

  @Post('workers')
  createWorker(@Body() body: StationCreateWorkerDto) {
    return this.station.createWorker(body.full_name, body.email);
  }

  @Get('queue')
  queue() {
    return this.station.queue();
  }

  @Get('workers/:id/finished')
  finished(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query('since') since?: string,
  ) {
    const from = since ? new Date(since) : new Date(Date.now() - 24 * 3600 * 1000);
    if (Number.isNaN(from.getTime())) throw new BadRequestException('Parameter since tidak valid');
    return this.station.finishedSince(id, from);
  }

  @Post('shoes/:id/accept')
  accept(@Param('id', new ParseUUIDPipe()) id: string, @Body() body: StationActionDto) {
    return this.station.accept(id, body.worker_id);
  }

  @Post('shoes/:id/finish')
  finish(@Param('id', new ParseUUIDPipe()) id: string, @Body() body: StationActionDto) {
    return this.station.finish(id, body.worker_id);
  }
}
