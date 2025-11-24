import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToMany, Index } from 'typeorm';
import { User } from './user.entity';
import { Category } from './category.entity';
import { PriceHistory } from './price-history.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  name: string;

  @Column({ nullable: true })
  imageUrl: string;

  @Column()
  size: string;

  @ManyToOne(() => User, user => user.products)
  user: User;

  @ManyToOne(() => Category)
  category: Category;

  @OneToMany(() => PriceHistory, priceHistory => priceHistory.product)
  priceHistory: PriceHistory[];

  @Index()
  @CreateDateColumn()
  createdAt: Date;
}