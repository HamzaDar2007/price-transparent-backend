import { DataSource } from 'typeorm';
import { User } from '../entities/user.entity';
import { Country } from '../entities/country.entity';
import { Category } from '../entities/category.entity';
import { Product } from '../entities/product.entity';
import { PriceHistory } from '../entities/price-history.entity';
import * as dotenv from 'dotenv';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_NAME || 'transparent_pricing',
  entities: [User, Country, Category, Product, PriceHistory],
  migrations: ['dist/database/migrations/*.js'],
  synchronize: false,
});