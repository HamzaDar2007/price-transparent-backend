import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { User } from './user.entity';

@Entity('countries')
export class Country {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  name: string;

  @Column({ unique: true })
  code: string;

  @Column()
  currency: string;

  @Column('text', { array: true })
  ecommerceStores: string[];

  @OneToMany(() => User, user => user.country)
  users: User[];
}