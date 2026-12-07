import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HealthNuggetCache } from '../entities/health-nugget-cache.entity';
import { HealthNuggetsController } from './health-nuggets.controller';
import { HealthNuggetsService } from './health-nuggets.service';

@Module({
  imports: [TypeOrmModule.forFeature([HealthNuggetCache])],
  controllers: [HealthNuggetsController],
  providers: [HealthNuggetsService],
})
export class HealthNuggetsModule {}
