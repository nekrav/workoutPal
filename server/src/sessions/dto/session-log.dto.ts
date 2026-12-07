import { ApiProperty } from '@nestjs/swagger';

import { SessionStatus } from '../../common/domain/types';

/** Response shape — identical to the mobile `SessionLog` model. */
export class SessionLogDto {
  quantity?: number | null;
  @ApiProperty()
  id!: string;

  @ApiProperty()
  exerciseId!: string;

  @ApiProperty()
  exerciseName!: string;

  @ApiProperty()
  plannedSeconds!: number;

  @ApiProperty()
  actualSeconds!: number;

  @ApiProperty()
  xp!: number;

  @ApiProperty({
    description: 'Leaderboard points: 10 per minute of exercise.',
  })
  score!: number;

  @ApiProperty({ enum: ['completed', 'stopped'] })
  status!: SessionStatus;

  @ApiProperty({ example: '2026-07-09T08:00:00.000Z' })
  startedAt!: string;

  @ApiProperty({ example: '2026-07-09T08:06:00.000Z' })
  completedAt!: string;

  @ApiProperty({ example: '2026-07-09' })
  logDate!: string;
}
