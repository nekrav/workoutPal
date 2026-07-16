import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

import { CreateReminderPlanDto } from './create-reminder-plan.dto';

/** Update payload — any field of the create payload, all optional. */
export class UpdateReminderPlanDto extends PartialType(CreateReminderPlanDto) {}

/** Dedicated toggle payload, mirroring the mobile `setReminderPlanEnabled`. */
export class SetReminderEnabledDto {
  @ApiProperty()
  @IsBoolean()
  enabled!: boolean;
}
