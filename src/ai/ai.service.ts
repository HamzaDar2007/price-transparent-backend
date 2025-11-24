import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly openai: OpenAI;

  constructor(private configService: ConfigService) {
    this.openai = new OpenAI({
      apiKey: this.configService.get<string>('OPENAI_API_KEY'),
    });
  }

  async analyzeProductImage(imageBase64: string): Promise<string> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Analyze this product image and provide a detailed product name that would be suitable for e-commerce search. Include brand, model, key features, and type. Be specific and concise.',
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/jpeg;base64,${imageBase64}`,
                },
              },
            ],
          },
        ],
        max_tokens: 150,
      });

      return response.choices[0]?.message?.content || 'Unknown product';
    } catch (error) {
      this.logger.error('Failed to analyze product image:', error);
      throw new Error('Failed to analyze product image');
    }
  }

  async enhanceProductName(productName: string, category: string): Promise<string> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a product search optimization expert. Enhance product names to be more searchable on e-commerce platforms.',
          },
          {
            role: 'user',
            content: `Enhance this product name for better e-commerce search results in the ${category} category: "${productName}". Make it more specific and searchable while keeping it concise.`,
          },
        ],
        max_tokens: 100,
      });

      return response.choices[0]?.message?.content || productName;
    } catch (error) {
      this.logger.error('Failed to enhance product name:', error);
      return productName;
    }
  }

  async analyzePriceTransparency(priceData: Array<{ store: string; price: number; currency: string }>): Promise<{
    averagePrice: number;
    lowestPrice: number;
    highestPrice: number;
    priceVariation: number;
    recommendation: string;
  }> {
    if (priceData.length === 0) {
      return {
        averagePrice: 0,
        lowestPrice: 0,
        highestPrice: 0,
        priceVariation: 0,
        recommendation: 'No price data available',
      };
    }

    const prices = priceData.map(item => item.price);
    const averagePrice = prices.reduce((sum, price) => sum + price, 0) / prices.length;
    const lowestPrice = Math.min(...prices);
    const highestPrice = Math.max(...prices);
    const priceVariation = ((highestPrice - lowestPrice) / averagePrice) * 100;

    let recommendation = '';
    if (priceVariation < 10) {
      recommendation = 'Prices are fairly consistent across stores. Any store would be a good choice.';
    } else if (priceVariation < 25) {
      recommendation = 'Moderate price variation. Consider the lowest priced option for best value.';
    } else {
      recommendation = 'Significant price variation detected. Strongly recommend comparing options before purchase.';
    }

    return {
      averagePrice: Math.round(averagePrice * 100) / 100,
      lowestPrice,
      highestPrice,
      priceVariation: Math.round(priceVariation * 100) / 100,
      recommendation,
    };
  }
}