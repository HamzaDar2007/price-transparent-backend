import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Product } from '../entities/product.entity';
import { PriceHistory } from '../entities/price-history.entity';
import { CountriesService } from '../countries/countries.service';
import axios from 'axios';
import * as cheerio from 'cheerio';

interface PriceResult {
  storeName: string;
  storeUrl: string;
  price: number;
  currency: string;
  isAvailable: boolean;
}

@Injectable()
export class PriceSearchService {
  private readonly logger = new Logger(PriceSearchService.name);

  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
    @InjectRepository(PriceHistory)
    private priceHistoryRepository: Repository<PriceHistory>,
    private countriesService: CountriesService,
    private configService: ConfigService,
  ) {}

  async searchPrices(productId: string): Promise<PriceHistory[]> {
    const product = await this.productsRepository.findOne({
      where: { id: productId },
      relations: ['user', 'user.country'],
    });

    if (!product || !product.user.country) {
      throw new Error('Product or user country not found');
    }

    const country = await this.countriesService.findById(product.user.country.id);
    if (!country) {
      throw new Error('Country not found');
    }
    


    const scrapePromises = country.ecommerceStores.map(async (store) => {
      try {
        return await this.scrapeStore(store, product.name, country.currency);
      } catch (error) {
        this.logger.error(`Failed to scrape ${store}: ${error.message}`);
        return null;
      }
    });

    const results = await Promise.all(scrapePromises);
    const priceResults = results.filter((result): result is PriceResult => result !== null);

    // Save price history
    const priceHistories = await Promise.all(
      priceResults.map(result =>
        this.priceHistoryRepository.save({
          product: { id: productId },
          storeName: result.storeName,
          storeUrl: result.storeUrl,
          price: result.price,
          currency: result.currency,
          isAvailable: result.isAvailable,
        })
      )
    );

    return priceHistories;
  }

  private async scrapeStore(store: string, productName: string, currency: string): Promise<PriceResult | null> {
    try {
      // This is a simplified scraping logic - in production, you'd need specific selectors for each store
      const searchUrl = this.buildSearchUrl(store, productName);
      const response = await axios.get(searchUrl, {
        headers: {
          'User-Agent': this.configService.get<string>('USER_AGENT') || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        timeout: parseInt(this.configService.get<string>('SCRAPE_TIMEOUT') || '10000'),
      });

      const $ = cheerio.load(response.data);
      const price = this.extractPrice($, store);

      if (price > 0) {
        return {
          storeName: this.getStoreName(store),
          storeUrl: searchUrl,
          price,
          currency,
          isAvailable: true,
        };
      }
    } catch (error) {
      this.logger.warn(`Scraping failed for ${store}: ${error.message}`);
    }

    return null;
  }

  private buildSearchUrl(store: string, productName: string): string {
    const encodedName = encodeURIComponent(productName);
    
    // Store-specific search URL patterns
    const searchPatterns: Record<string, string> = {
      'amazon.com': `https://www.amazon.com/s?k=${encodedName}`,
      'amazon.co.uk': `https://www.amazon.co.uk/s?k=${encodedName}`,
      'amazon.de': `https://www.amazon.de/s?k=${encodedName}`,
      'amazon.fr': `https://www.amazon.fr/s?k=${encodedName}`,
      'amazon.in': `https://www.amazon.in/s?k=${encodedName}`,
      'amazon.ca': `https://www.amazon.ca/s?k=${encodedName}`,
      'walmart.com': `https://www.walmart.com/search?q=${encodedName}`,
      'flipkart.com': `https://www.flipkart.com/search?q=${encodedName}`,
    };

    return searchPatterns[store] || `https://${store}/search?q=${encodedName}`;
  }

  private extractPrice($: cheerio.CheerioAPI, store: string): number {
    // Store-specific price selectors - this is simplified
    const priceSelectors: Record<string, string[]> = {
      'amazon.com': ['.a-price-whole', '.a-offscreen', '.a-price .a-offscreen'],
      'amazon.co.uk': ['.a-price-whole', '.a-offscreen', '.a-price .a-offscreen'],
      'amazon.de': ['.a-price-whole', '.a-offscreen', '.a-price .a-offscreen'],
      'amazon.fr': ['.a-price-whole', '.a-offscreen', '.a-price .a-offscreen'],
      'amazon.in': ['.a-price-whole', '.a-offscreen', '.a-price .a-offscreen'],
      'amazon.ca': ['.a-price-whole', '.a-offscreen', '.a-price .a-offscreen'],
      'walmart.com': ['[data-testid="price-current"]', '.price-current'],
      'flipkart.com': ['._30jeq3', '._1_WHN1'],
    };

    const selectors = priceSelectors[store] || ['.price', '[class*="price"]'];

    for (const selector of selectors) {
      const priceText = $(selector).first().text().trim();
      if (priceText) {
        const price = this.parsePrice(priceText);
        if (price > 0) return price;
      }
    }

    return 0;
  }

  private parsePrice(priceText: string): number {
    // Remove currency symbols and extract numeric value
    const cleanPrice = priceText.replace(/[^\d.,]/g, '');
    const price = parseFloat(cleanPrice.replace(',', '.'));
    return isNaN(price) ? 0 : price;
  }

  private getStoreName(store: string): string {
    const storeNames: Record<string, string> = {
      'amazon.com': 'Amazon US',
      'amazon.co.uk': 'Amazon UK',
      'amazon.de': 'Amazon DE',
      'amazon.fr': 'Amazon FR',
      'amazon.in': 'Amazon IN',
      'amazon.ca': 'Amazon CA',
      'walmart.com': 'Walmart',
      'flipkart.com': 'Flipkart',
    };

    return storeNames[store] || store;
  }
}