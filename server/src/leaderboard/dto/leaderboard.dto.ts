import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export type LeaderboardScope = 'week' | 'allTime';

/** Mirrors the mobile `LeaderboardEntry`. */
export class LeaderboardEntryDto {
  @ApiPropertyOptional()
  playerId?: string;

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
  @ApiPropertyOptional()
  canModerate?: boolean;

  @ApiProperty({ enum: ['week', 'allTime'] })
  scope!: LeaderboardScope;

  @ApiProperty({ type: [LeaderboardEntryDto] })
  entries!: LeaderboardEntryDto[];

  @ApiProperty({ type: LeaderboardEntryDto, nullable: true })
  currentUserEntry!: LeaderboardEntryDto | null;

  @ApiProperty()
  totalPlayers!: number;
}
