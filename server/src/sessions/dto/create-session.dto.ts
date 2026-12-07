import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinLength,
  Max,
} from 'class-validator';

import { SessionStatus } from '../../common/domain/types';

/**
 * Log payload — mirrors the mobile `NewSessionLog` (a SessionLog without id).
 * `xp` and `score` are optional: if omitted the server computes them with the
 * same rules as the app (so a client that offloads scoring stays consistent).
 */
export class CreateSessionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000)
  quantity?: number | null;
  @ApiProperty()
  @IsString()
  exerciseId!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  exerciseName!: string;

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  plannedSeconds!: number;

  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  actualSeconds!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  xp?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  score?: number;

  @ApiProperty({ enum: ['completed', 'stopped'] })
  @IsIn(['completed', 'stopped'])
  status!: SessionStatus;

  @ApiProperty({ example: '2026-07-09T08:00:00.000Z' })
  @IsDateString()
  startedAt!: string;

  @ApiProperty({ example: '2026-07-09T08:06:00.000Z' })
  @IsDateString()
  completedAt!: string;

  @ApiProperty({ example: '2026-07-09' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'logDate must be YYYY-MM-DD.' })
  logDate!: string;
}
