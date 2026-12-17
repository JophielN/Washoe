import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { WashersController } from './washers.controller.js';
import { WashersService } from './washers.service.js';

@Module({
  imports: [UsersModule],
  controllers: [WashersController],
  providers: [WashersService],
})
export class WashersModule {}
