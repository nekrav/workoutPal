import { ApiProperty } from '@nestjs/swagger';

/** Mirrors the mobile `DayActivity` model — one aggregated row per calendar day. */
export class DayActivityDto {
  @ApiProperty({ example: '2026-07-09' })
  logDate!: string;

  @ApiProperty()
  completedCount!: number;

  @ApiProperty()
  xp!: number;

  @ApiProperty()
  score!: number;

  @ApiProperty()
  activeSeconds!: number;
}
