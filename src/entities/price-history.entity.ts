import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, Index } from 'typeorm';
import { Product } from './product.entity';

@Entity('price_history')
export class PriceHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Product, product => product.priceHistory)
  product: Product;

  @Index()
  @Column()
  storeName: string;

  @Column()
  storeUrl: string;

  @Column('decimal', { precision: 10, scale: 2 })
  price: number;

  @Column()
  currency: string;

  @Column({ default: true })
  isAvailable: boolean;

  @Index()
  @CreateDateColumn()
  scannedAt: Date;
}