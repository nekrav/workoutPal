import { ApiProperty } from '@nestjs/swagger';

export type LeaderboardScope = 'week' | 'allTime';

/** Mirrors the mobile `LeaderboardEntry`. */
export class LeaderboardEntryDto {
  @ApiProperty()
  rank!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  score!: number;

  @ApiProperty()
  isCurrentUser!: boolean;
}

/** Mirrors the mobile `Leaderboard`. */
export class LeaderboardDto {
  @ApiProperty({ enum: ['week', 'allTime'] })
  scope!: LeaderboardScope;

  @ApiProperty({ type: [LeaderboardEntryDto] })
  entries!: LeaderboardEntryDto[];

  @ApiProperty({ type: LeaderboardEntryDto, nullable: true })
  currentUserEntry!: LeaderboardEntryDto | null;

  @ApiProperty()
  totalPlayers!: number;
}
