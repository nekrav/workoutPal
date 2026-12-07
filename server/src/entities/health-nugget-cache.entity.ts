import { Column, Entity, PrimaryColumn } from 'typeorm';
import { HealthNugget } from '../health-nuggets/medlineplus';

@Entity('health_nugget_cache')
export class HealthNuggetCache {
  @PrimaryColumn({ type: 'varchar', length: 24 })
  id!: string;

  @Column({ type: 'jsonb' })
  item!: HealthNugget;

  @Column({ type: 'timestamptz' })
  fetchedAt!: Date;
}
