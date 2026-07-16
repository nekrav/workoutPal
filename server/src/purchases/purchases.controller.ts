import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  AuthenticatedUser,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PremiumEntitlementDto, VerifyPurchaseDto } from './purchase.dto';
import { PurchasesService } from './purchases.service';

@ApiTags('purchases')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('v1/purchases')
export class PurchasesController {
  constructor(private readonly purchases: PurchasesService) {}

  @Get('entitlement')
  @ApiOperation({ summary: 'Get the caller’s premium entitlement.' })
  getEntitlement(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PremiumEntitlementDto> {
    return this.purchases.getEntitlement(user.id);
  }

  @Post('verify')
  @ApiOperation({ summary: 'Verify and link a store purchase to the caller.' })
  verify(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: VerifyPurchaseDto,
  ): Promise<PremiumEntitlementDto> {
    return this.purchases.verify(user.id, input);
  }
}
