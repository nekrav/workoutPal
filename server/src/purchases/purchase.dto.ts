import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class VerifyPurchaseDto {
  @ApiProperty({ enum: ['ios', 'android'] })
  @IsIn(['ios', 'android'])
  platform!: 'ios' | 'android';

  @ApiProperty({ example: 'com.milleniumgroup.workoutpal.premium.lifetime' })
  @IsString()
  @MaxLength(160)
  productId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  transactionId?: string | null;

  @ApiPropertyOptional({ description: 'Base64 App Store receipt.' })
  @IsOptional()
  @IsString()
  receipt?: string | null;

  @ApiPropertyOptional({ description: 'Google Play purchase token.' })
  @IsOptional()
  @IsString()
  purchaseToken?: string | null;
}

export class PremiumEntitlementDto {
  @ApiProperty()
  active!: boolean;

  @ApiPropertyOptional()
  productId!: string | null;

  @ApiPropertyOptional({ enum: ['ios', 'android'] })
  platform!: 'ios' | 'android' | null;
}
