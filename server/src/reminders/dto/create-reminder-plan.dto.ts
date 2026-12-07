import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsOptional,
  MaxLength,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

import { ReminderMode, Weekday } from '../../common/domain/types';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Create/replace payload — mirrors the mobile `NewReminderPlan` type. */
export class CreateReminderPlanDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  label!: string;

  @ApiProperty({ minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  intervalMinutes!: number;

  @ApiProperty({ example: '09:00' })
  @Matches(TIME_PATTERN, { message: 'startTime must be HH:MM (24h).' })
  startTime!: string;

  @ApiProperty({ example: '17:00' })
  @Matches(TIME_PATTERN, { message: 'endTime must be HH:MM (24h).' })
  endTime!: string;

  @ApiProperty({ type: [Number], description: '0 = Sunday … 6 = Saturday' })
  @IsArray()
  @ArrayMaxSize(7)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  days!: Weekday[];

  @ApiProperty({ enum: ['random', 'ordered', 'exercise'] })
  @IsIn(['random', 'ordered', 'exercise'])
  mode!: ReminderMode;

  @ApiPropertyOptional({ description: 'Required when mode is "exercise".' })
  @ValidateIf((o) => o.mode === 'exercise')
  @IsString()
  @MinLength(1, { message: 'exerciseId is required when mode is "exercise".' })
  exerciseId?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(128, { each: true })
  exerciseIds?: string[];

  @ApiProperty()
  @IsBoolean()
  enabled!: boolean;
}
