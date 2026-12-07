import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ReminderMode, Weekday } from '../../common/domain/types';

/** Response shape — identical to the mobile `ReminderPlan` model. */
export class ReminderPlanDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  label!: string;

  @ApiProperty()
  intervalMinutes!: number;

  @ApiProperty({ example: '09:00' })
  startTime!: string;

  @ApiProperty({ example: '17:00' })
  endTime!: string;

  @ApiProperty({ type: [Number], description: '0 = Sunday … 6 = Saturday' })
  days!: Weekday[];

  @ApiProperty({ enum: ['random', 'ordered', 'exercise'] })
  mode!: ReminderMode;

  @ApiPropertyOptional()
  exerciseId?: string;

  @ApiPropertyOptional({ type: [String] })
  exerciseIds?: string[];

  @ApiProperty()
  enabled!: boolean;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}
