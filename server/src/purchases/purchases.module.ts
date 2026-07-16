import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PremiumEntitlement } from '../entities/premium-entitlement.entity';
import { PurchasesController } from './purchases.controller';
import { PurchasesService } from './purchases.service';
import { ReceiptVerifier } from './receipt-verifier';

@Module({
  imports: [TypeOrmModule.forFeature([PremiumEntitlement])],
  controllers: [PurchasesController],
  providers: [PurchasesService, ReceiptVerifier],
  exports: [PurchasesService],
})
export class PurchasesModule {}
