import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Exercise } from '../../entities';
import { ExercisesModule } from '../../exercises/exercises.module';
import { SessionsModule } from '../../sessions/sessions.module';
import { UsersModule } from '../../users/users.module';
import { WorkoutsModule } from '../../workouts/workouts.module';
import { SeedService } from './seed.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Exercise]),
    ExercisesModule,
    UsersModule,
    WorkoutsModule,
    SessionsModule,
  ],
  providers: [SeedService],
  exports: [SeedService],
})
export class SeedModule {}
