import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { User } from './user.entity';

@Entity({ name: 'premium_entitlements' })
@Index('idx_premium_entitlements_owner', ['ownerId'])
@Index('idx_premium_entitlements_transaction', ['transactionId'], {
  unique: true,
})
@Index('idx_premium_entitlements_token_hash', ['purchaseTokenHash'], {
  unique: true,
})
export class PremiumEntitlement {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id!: string;

  @Column({ name: 'owner_id', type: 'varchar', length: 64 })
  ownerId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner!: User;

  @Column({ type: 'varchar', length: 16 })
  platform!: 'ios' | 'android';

  @Column({ name: 'product_id', type: 'varchar', length: 160 })
  productId!: string;

  @Column({ name: 'transaction_id', type: 'varchar', length: 255 })
  transactionId!: string;

  @Column({ name: 'purchase_token_hash', type: 'varchar', length: 64 })
  purchaseTokenHash!: string;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @Column({ name: 'purchased_at', type: 'timestamptz' })
  purchasedAt!: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
