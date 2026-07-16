import { PartialType } from '@nestjs/swagger';

import { CreateWorkoutDto } from './create-workout.dto';

/**
 * Update payload. Any provided field replaces the stored value; provided
 * `exercises` / `schedule` arrays replace the full set (mirroring how the app
 * rebuilds a workout rather than patching individual rows).
 */
export class UpdateWorkoutDto extends PartialType(CreateWorkoutDto) {}
