import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { StationController } from './station.controller.js';
import { StationKeyGuard } from './station.guard.js';
import { StationService } from './station.service.js';

@Module({
  imports: [UsersModule],
  controllers: [StationController],
  providers: [StationService, StationKeyGuard],
})
export class StationModule {}
