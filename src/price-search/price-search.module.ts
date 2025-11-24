import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PriceSearchService } from './price-search.service';
import { Product } from '../entities/product.entity';
import { PriceHistory } from '../entities/price-history.entity';
import { CountriesModule } from '../countries/countries.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, PriceHistory]),
    CountriesModule,
  ],
  providers: [PriceSearchService],
  exports: [PriceSearchService],
})
export class PriceSearchModule {}