import { ApiProperty } from '@nestjs/swagger';

/** Aggregate progress for the signed-in user (drives the app's stats screen). */
export class StatsDto {
  @ApiProperty({ description: 'All-time XP.' })
  totalXp!: number;

  @ApiProperty({ description: 'All-time leaderboard points.' })
  totalScore!: number;

  @ApiProperty({ description: 'Points earned in the trailing 7 days.' })
  weeklyScore!: number;

  @ApiProperty({ description: 'Current consecutive-day streak.' })
  streak!: number;

  @ApiProperty({ description: 'Number of completed sessions all-time.' })
  completedSessions!: number;

  @ApiProperty({
    example: '2026-07-09',
    description: "Server's local date key.",
  })
  todayKey!: string;
}
