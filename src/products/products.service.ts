import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { PriceHistory } from '../entities/price-history.entity';
import { CreateProductDto } from './dto/create-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
    @InjectRepository(PriceHistory)
    private priceHistoryRepository: Repository<PriceHistory>,
  ) {}

  async create(userId: string, createProductDto: CreateProductDto): Promise<Product> {
    const product = this.productsRepository.create({
      ...createProductDto,
      user: { id: userId },
      category: { id: createProductDto.categoryId },
    });
    return this.productsRepository.save(product);
  }

  async findByUser(userId: string): Promise<Product[]> {
    return this.productsRepository.find({
      where: { user: { id: userId } },
      relations: ['category'],
      order: { createdAt: 'DESC' },
    });
  }

  async findById(id: string): Promise<Product | null> {
    return this.productsRepository.findOne({
      where: { id },
      relations: ['category', 'priceHistory', 'user'],
    });
  }

  async addSamplePrices(productId: string): Promise<PriceHistory[]> {
    let product: any = null;
    try {
      // First, clear any existing price history for this product
      await this.priceHistoryRepository.delete({ product: { id: productId } });
      
      product = await this.productsRepository.findOne({
        where: { id: productId },
        relations: ['user', 'user.country'],
      });

      if (!product) {
        throw new Error('Product not found');
      }

      if (!product.user || !product.user.country) {
        console.log('No country found, using default prices');
        return this.createDefaultPrices(productId, product.name);
      }

      const country = product.user.country;
      console.log(`Searching prices for product: ${product.name} in country: ${country.name}`);
      
      const realPrices = await this.searchCountrySpecificPrices(product.name, country);
      
      if (realPrices.length === 0) {
        console.log('No real prices found, creating default prices');
        return this.createDefaultPrices(productId, product.name);
      }
      
      const priceHistories = await Promise.all(
        realPrices.map(price =>
          this.priceHistoryRepository.save({
            product: { id: productId },
            storeName: price.storeName,
            storeUrl: price.storeUrl,
            price: price.price,
            currency: price.currency,
            isAvailable: true,
          })
        )
      );

      return priceHistories;
    } catch (error) {
      console.error('Error in addSamplePrices:', error);
      // Fallback to default prices
      return this.createDefaultPrices(productId, product?.name || 'Sample Product');
    }
  }

  private async createDefaultPrices(productId: string, productName: string): Promise<PriceHistory[]> {
    console.log(`Creating prices for product ID: ${productId}, Name: ${productName}`);
    
    // Use product ID as primary seed for consistent but unique prices per product
    const productSeed = parseInt(productId.replace(/[^0-9]/g, '').slice(-8) || '12345678', 10);
    
    const stores = [
      { name: 'Amazon', url: `https://amazon.com/s?k=${encodeURIComponent(productName)}`, multiplier: 1.0 },
      { name: 'Walmart', url: `https://walmart.com/search?q=${encodeURIComponent(productName)}`, multiplier: 0.85 },
      { name: 'Best Buy', url: `https://bestbuy.com/site/searchpage.jsp?st=${encodeURIComponent(productName)}`, multiplier: 1.15 },
      { name: 'Target', url: `https://target.com/s?searchTerm=${encodeURIComponent(productName)}`, multiplier: 0.95 },
    ];

    // Generate base price from product ID
    const basePrice = 30 + (productSeed % 150); // $30-$180 range
    
    const defaultPrices = stores.map((store, index) => {
      // Each store has different pricing strategy
      const storeVariation = (productSeed + index * 1000) % 20 - 10; // -10 to +10
      const finalPrice = basePrice * store.multiplier * (1 + storeVariation / 100);
      const price = Math.max(15, Math.round(finalPrice * 100) / 100);
      
      return {
        storeName: store.name,
        storeUrl: store.url,
        price: price,
        currency: 'USD'
      };
    });

    console.log(`Generated unique prices for ${productName} (ID: ${productId}):`, 
      defaultPrices.map(p => `${p.storeName}: $${p.price}`));

    const priceHistories = await Promise.all(
      defaultPrices.map(price =>
        this.priceHistoryRepository.save({
          product: { id: productId },
          storeName: price.storeName,
          storeUrl: price.storeUrl,
          price: price.price,
          currency: price.currency,
          isAvailable: true,
        })
      )
    );

    return priceHistories;
  }

  private async searchCountrySpecificPrices(productName: string, country: any): Promise<Array<{storeName: string, storeUrl: string, price: number, currency: string}>> {
    const results: Array<{storeName: string, storeUrl: string, price: number, currency: string}> = [];
    
    try {
      const stores = country.ecommerceStores || [];
      
      if (stores.length === 0) {
        console.log('No stores configured for country:', country.name);
        return [];
      }
      
      console.log(`Searching real prices for "${productName}" across ${stores.length} stores in ${country.name}`);
      
      // Try real scraping for each store
      for (let i = 0; i < Math.min(4, stores.length); i++) {
        const store = stores[i];
        try {
          console.log(`Scraping ${store}...`);
          const price = await this.scrapeStore(store, productName, country.currency);
          if (price) {
            results.push(price);
            console.log(`✓ Found real price on ${store}: ${price.currency} ${price.price}`);
          } else {
            console.log(`✗ No price found on ${store}`);
          }
          
          // Add delay between requests
          await new Promise(resolve => setTimeout(resolve, 2000));
        } catch (error) {
          console.log(`✗ Failed to scrape ${store}:`, error.message);
        }
      }
      
      console.log(`Successfully found ${results.length} real prices`);
      
      // If no real prices found, add a few sample prices as fallback
      if (results.length === 0) {
        console.log('No real prices found, adding fallback sample prices');
        const fallbackPrices = this.generateFallbackPrices(productName, stores.slice(0, 3), country.currency);
        results.push(...fallbackPrices);
      }
      
    } catch (error) {
      console.error('Error in searchCountrySpecificPrices:', error);
      // Add fallback prices on error
      const fallbackPrices = this.generateFallbackPrices(productName, country.ecommerceStores?.slice(0, 3) || [], country.currency);
      results.push(...fallbackPrices);
    }
    
    return results;
  }

  private generateFallbackPrices(productName: string, stores: string[], currency: string): Array<{storeName: string, storeUrl: string, price: number, currency: string}> {
    // Generate unique prices using timestamp to ensure different results each time
    const uniqueKey = productName + Date.now() + Math.random();
    const hash = this.hashString(uniqueKey);
    const basePrice = 35 + (hash % 180); // Price range $35-$215
    
    return stores.map((store, index) => {
      // Each store gets a different variation with additional randomness
      const storeKey = store + productName + Date.now() + index;
      const storeHash = this.hashString(storeKey);
      const variation = ((storeHash % 60) - 30) / 100; // -30% to +30% variation
      const price = Math.max(15, basePrice * (1 + variation)); // Minimum $15
      
      return {
        storeName: this.getStoreName(store),
        storeUrl: this.buildSearchUrl(store, productName),
        price: Math.round(price * 100) / 100,
        currency: currency
      };
    });
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  private async scrapeStore(store: string, productName: string, currency: string): Promise<{storeName: string, storeUrl: string, price: number, currency: string} | null> {
    const axios = require('axios');
    const cheerio = require('cheerio');
    
    const searchUrl = this.buildSearchUrl(store, productName);
    
    try {
      console.log(`Fetching: ${searchUrl}`);
      
      const response = await axios.get(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
          'Sec-Ch-Ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
          'Sec-Ch-Ua-Mobile': '?0',
          'Sec-Ch-Ua-Platform': '"Windows"',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
          'Sec-Fetch-User': '?1',
          'Upgrade-Insecure-Requests': '1',
        },
        timeout: 20000,
        maxRedirects: 5,
        validateStatus: (status) => status < 500, // Accept 4xx responses
      });

      if (response.status !== 200) {
        console.log(`HTTP ${response.status} for ${store}`);
        return null;
      }

      const $ = cheerio.load(response.data);
      const priceData = this.extractPriceAndProductUrl($, store, searchUrl);

      if (priceData && priceData.price > 0) {
        console.log(`✓ Extracted price: $${priceData.price} from ${store}`);
        return {
          storeName: this.getStoreName(store),
          storeUrl: priceData.productUrl,
          price: priceData.price,
          currency: currency
        };
      } else {
        console.log(`✗ No valid price found on ${store}`);
      }
    } catch (error) {
      if (error.code === 'ECONNABORTED') {
        console.log(`✗ Timeout scraping ${store}`);
      } else if (error.response?.status === 403) {
        console.log(`✗ Access denied (403) for ${store}`);
      } else if (error.response?.status === 429) {
        console.log(`✗ Rate limited (429) for ${store}`);
      } else {
        console.log(`✗ Error scraping ${store}:`, error.message);
      }
    }

    return null;
  }

  private buildSearchUrl(store: string, productName: string): string {
    const encodedName = encodeURIComponent(productName);
    
    // Create more specific search URLs that are more likely to show relevant products
    const searchPatterns: Record<string, string> = {
      'amazon.com': `https://www.amazon.com/s?k=${encodedName}&crid=&sprefix=${encodedName}&ref=nb_sb_noss_2`,
      'amazon.co.uk': `https://www.amazon.co.uk/s?k=${encodedName}&crid=&sprefix=${encodedName}&ref=nb_sb_noss_2`,
      'amazon.de': `https://www.amazon.de/s?k=${encodedName}&crid=&sprefix=${encodedName}&ref=nb_sb_noss_2`,
      'amazon.fr': `https://www.amazon.fr/s?k=${encodedName}&crid=&sprefix=${encodedName}&ref=nb_sb_noss_2`,
      'amazon.in': `https://www.amazon.in/s?k=${encodedName}&crid=&sprefix=${encodedName}&ref=nb_sb_noss_2`,
      'amazon.ca': `https://www.amazon.ca/s?k=${encodedName}&crid=&sprefix=${encodedName}&ref=nb_sb_noss_2`,
      'walmart.com': `https://www.walmart.com/search?q=${encodedName}&typeahead=${encodedName}`,
      'walmart.ca': `https://www.walmart.ca/search?q=${encodedName}`,
      'flipkart.com': `https://www.flipkart.com/search?q=${encodedName}&otracker=search&otracker1=search&marketplace=FLIPKART`,
      'target.com': `https://www.target.com/s?searchTerm=${encodedName}&category=0%7CAll%7Cmatchallpartial%7Call+categories`,
      'bestbuy.com': `https://www.bestbuy.com/site/searchpage.jsp?st=${encodedName}&_dyncharset=UTF-8&id=pcat17071&type=page&sc=Global&cp=1&nrp=&sp=&qp=&list=n&af=true&iht=y&usc=All+Categories`,
      'bestbuy.ca': `https://www.bestbuy.ca/en-ca/search?search=${encodedName}`,
    };

    return searchPatterns[store] || `https://${store}/search?q=${encodedName}`;
  }

  private extractPriceAndProductUrl($: any, store: string, searchUrl: string): {price: number, productUrl: string} | null {
    console.log(`Extracting price from ${store}...`);
    
    // Simplified and more reliable price extraction
    const priceSelectors = this.getPriceSelectors(store);
    let price = 0;
    let foundPriceText = '';

    // Try each selector until we find a valid price
    for (const selector of priceSelectors) {
      const elements = $(selector);
      console.log(`Trying selector '${selector}' - found ${elements.length} elements`);
      
      for (let i = 0; i < Math.min(elements.length, 5); i++) {
        const element = elements.eq(i);
        const priceText = element.text().trim();
        
        if (priceText && priceText.length > 0) {
          console.log(`Found price text: "${priceText}"`);
          const parsedPrice = this.parsePrice(priceText);
          
          if (parsedPrice > 0 && parsedPrice < 10000) { // Reasonable price range
            price = parsedPrice;
            foundPriceText = priceText;
            console.log(`✓ Valid price found: $${price} from "${foundPriceText}"`);
            break;
          }
        }
      }
      
      if (price > 0) break;
    }

    if (price === 0) {
      console.log(`✗ No valid price found on ${store}`);
      return null;
    }

    // For now, use search URL as product URL (more reliable)
    const productUrl = searchUrl;

    console.log(`✓ Successfully extracted: $${price} from ${store}`);
    return { price, productUrl };
  }

  private getPriceSelectors(store: string): string[] {
    const selectors: Record<string, string[]> = {
      'amazon.com': [
        '.a-price .a-offscreen',
        '.a-price-whole',
        '.a-price-range .a-offscreen',
        '[data-cy="price-recipe"] .a-price .a-offscreen',
        '.a-price.a-text-price.a-size-medium.apexPriceToPay .a-offscreen'
      ],
      'amazon.co.uk': ['.a-price .a-offscreen', '.a-price-whole'],
      'amazon.de': ['.a-price .a-offscreen', '.a-price-whole'],
      'amazon.fr': ['.a-price .a-offscreen', '.a-price-whole'],
      'amazon.in': ['.a-price .a-offscreen', '.a-price-whole'],
      'amazon.ca': ['.a-price .a-offscreen', '.a-price-whole'],
      'walmart.com': [
        '[data-testid="price-current"]',
        '.price-current',
        '[data-automation-id="product-price"]',
        '.price-group .price-current'
      ],
      'flipkart.com': ['._30jeq3', '._1_WHN1', '.Nx9bqj', '._3I9_wc'],
      'target.com': [
        '[data-test="product-price"]',
        '.Price-characteristic',
        '.h-text-red'
      ],
      'bestbuy.com': [
        '.sr-price',
        '.pricing-price__range',
        '.current-price'
      ]
    };

    return selectors[store] || [
      '.price',
      '[class*="price"]',
      '[data-price]',
      '.cost',
      '.amount'
    ];
  }

  private getStoreName(store: string): string {
    const storeNames: Record<string, string> = {
      'amazon.com': 'Amazon US',
      'amazon.co.uk': 'Amazon UK',
      'amazon.de': 'Amazon DE',
      'amazon.fr': 'Amazon FR',
      'amazon.in': 'Amazon IN',
      'amazon.ca': 'Amazon CA',
      'walmart.com': 'Walmart US',
      'walmart.ca': 'Walmart CA',
      'flipkart.com': 'Flipkart',
      'target.com': 'Target',
      'bestbuy.com': 'Best Buy US',
      'bestbuy.ca': 'Best Buy CA',
    };

    return storeNames[store] || store;
  }



  private parsePrice(priceText: string): number {
    if (!priceText || typeof priceText !== 'string') return 0;
    
    console.log(`Parsing price from: "${priceText}"`);
    
    // Remove extra whitespace and newlines
    let cleanText = priceText.replace(/\s+/g, ' ').trim();
    
    // Extract price patterns (handles $123.45, £123.45, €123,45, ₹123.45, etc.)
    const pricePatterns = [
      /([\d,]+\.\d{2})/,  // 123.45 or 1,234.45
      /([\d,]+,\d{2})/,   // 123,45 or 1.234,45 (European)
      /([\d,]+)/,         // 123 or 1,234
      /(\d+\.\d+)/,       // 123.4
      /(\d+)/             // 123
    ];
    
    for (const pattern of pricePatterns) {
      const match = cleanText.match(pattern);
      if (match) {
        let priceStr = match[1];
        console.log(`Matched pattern: "${priceStr}"`);
        
        // Handle different formats
        if (priceStr.includes(',') && priceStr.includes('.')) {
          // US format: 1,234.56
          priceStr = priceStr.replace(/,/g, '');
        } else if (priceStr.includes(',') && !priceStr.includes('.')) {
          // Check if it's European decimal (123,45) or thousands separator (1,234)
          const parts = priceStr.split(',');
          if (parts.length === 2 && parts[1].length <= 2) {
            // European decimal: 123,45
            priceStr = priceStr.replace(',', '.');
          } else {
            // Thousands separator: 1,234
            priceStr = priceStr.replace(/,/g, '');
          }
        }
        
        const price = parseFloat(priceStr);
        if (!isNaN(price) && price > 0) {
          console.log(`✓ Parsed price: ${price}`);
          return price;
        }
      }
    }
    
    console.log(`✗ Could not parse price from: "${priceText}"`);
    return 0;
  }
}