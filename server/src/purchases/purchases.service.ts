import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash } from 'crypto';
import { DataSource, Repository } from 'typeorm';

import { createId } from '../common/utils/id';
import { PremiumEntitlement } from '../entities/premium-entitlement.entity';
import { claimAction } from './claim-policy';
import { PremiumEntitlementDto, VerifyPurchaseDto } from './purchase.dto';
import {
  isPremiumProductId,
  premiumProductId,
  ReceiptVerifier,
} from './receipt-verifier';

const digest = (value: string): string =>
  createHash('sha256').update(value).digest('hex');

@Injectable()
export class PurchasesService {
  constructor(
    @InjectRepository(PremiumEntitlement)
    private readonly entitlements: Repository<PremiumEntitlement>,
    private readonly verifier: ReceiptVerifier,
    private readonly dataSource: DataSource,
  ) {}

  async getEntitlement(userId: string): Promise<PremiumEntitlementDto> {
    const row = await this.entitlements.findOne({
      where: { ownerId: userId, active: true },
      order: { purchasedAt: 'DESC' },
    });
    return this.toDto(row);
  }

  async isPremium(userId: string): Promise<boolean> {
    const row = await this.entitlements.findOne({
      where: { ownerId: userId, active: true },
      select: { id: true },
    });
    return row !== null;
  }

  async verify(
    userId: string,
    input: VerifyPurchaseDto,
  ): Promise<PremiumEntitlementDto> {
    const expectedProductId = premiumProductId(input.platform);
    if (!isPremiumProductId(input.platform, input.productId)) {
      throw new BadRequestException('Unknown premium product.');
    }

    const verified =
      input.platform === 'ios'
        ? await this.verifier.verifyApple(
            input.receipt ?? '',
            input.transactionId,
          )
        : await this.verifier.verifyGoogle(input.purchaseToken ?? '');
    const tokenHash = digest(
      input.platform === 'android'
        ? (input.purchaseToken ?? '')
        : `ios:${verified.transactionId}`,
    );

    return this.dataSource.transaction(async (manager) => {
      // Serialize every attempt to claim the same proof so uniqueness races
      // become deterministic account conflicts rather than database errors.
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        `premium-claim:${tokenHash}`,
      ]);
      const repository = manager.getRepository(PremiumEntitlement);
      const claimed = await repository.findOne({
        where: [
          { transactionId: verified.transactionId },
          { purchaseTokenHash: tokenHash },
        ],
      });
      const action = claimAction(claimed, userId);
      if (action === 'conflict') {
        throw new ConflictException(
          'This store purchase is already linked to another account.',
        );
      }

      const entitlement = repository.merge(
        claimed ??
          repository.create({ id: createId('premium'), ownerId: userId }),
        {
          platform: input.platform,
          productId: expectedProductId,
          transactionId: verified.transactionId,
          purchaseTokenHash: tokenHash,
          active: true,
          purchasedAt: verified.purchasedAt,
        },
      );
      return this.toDto(await repository.save(entitlement));
    });
  }

  private toDto(row: PremiumEntitlement | null): PremiumEntitlementDto {
    return row?.active
      ? { active: true, productId: row.productId, platform: row.platform }
      : { active: false, productId: null, platform: null };
  }
}
