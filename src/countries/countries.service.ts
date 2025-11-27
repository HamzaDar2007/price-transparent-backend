import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Country } from '../entities/country.entity';

@Injectable()
export class CountriesService {
  constructor(
    @InjectRepository(Country)
    private countriesRepository: Repository<Country>,
  ) {}

  async findAll(): Promise<Country[]> {
    try {
      const countries = await this.countriesRepository.find();
      
      // If no countries in database, return hardcoded list
      if (countries.length === 0) {
        return [
          { id: 1, name: 'United States', code: 'US', currency: 'USD', ecommerceStores: ['amazon.com', 'walmart.com'] },
          { id: 2, name: 'United Kingdom', code: 'UK', currency: 'GBP', ecommerceStores: ['amazon.co.uk', 'argos.co.uk'] },
          { id: 3, name: 'Germany', code: 'DE', currency: 'EUR', ecommerceStores: ['amazon.de', 'otto.de'] },
          { id: 4, name: 'France', code: 'FR', currency: 'EUR', ecommerceStores: ['amazon.fr', 'cdiscount.com'] },
          { id: 5, name: 'India', code: 'IN', currency: 'INR', ecommerceStores: ['amazon.in', 'flipkart.com'] },
          { id: 6, name: 'Canada', code: 'CA', currency: 'CAD', ecommerceStores: ['amazon.ca', 'walmart.ca'] }
        ] as Country[];
      }
      
      return countries;
    } catch (error) {
      // If database error, return hardcoded list
      return [
        { id: 1, name: 'United States', code: 'US', currency: 'USD', ecommerceStores: ['amazon.com', 'walmart.com'] },
        { id: 2, name: 'United Kingdom', code: 'UK', currency: 'GBP', ecommerceStores: ['amazon.co.uk', 'argos.co.uk'] },
        { id: 3, name: 'Germany', code: 'DE', currency: 'EUR', ecommerceStores: ['amazon.de', 'otto.de'] },
        { id: 4, name: 'France', code: 'FR', currency: 'EUR', ecommerceStores: ['amazon.fr', 'cdiscount.com'] },
        { id: 5, name: 'India', code: 'IN', currency: 'INR', ecommerceStores: ['amazon.in', 'flipkart.com'] },
        { id: 6, name: 'Canada', code: 'CA', currency: 'CAD', ecommerceStores: ['amazon.ca', 'walmart.ca'] }
      ] as Country[];
    }
  }

  async findById(id: number): Promise<Country | null> {
    return this.countriesRepository.findOne({ where: { id } });
  }
}