import { Controller, Get, Post, Body, Param, UseGuards, Request, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '../common/decorators/throttle.decorator';
import { ThrottleGuard } from '../common/guards/throttle.guard';
import { ProductsService } from './products.service';
import { PriceSearchService } from '../price-search/price-search.service';
import { AiService } from '../ai/ai.service';
import { CategoriesService } from '../categories/categories.service';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateProductWithImageDto } from './dto/create-product-with-image.dto';
import { diskStorage } from 'multer';
import { extname } from 'path';
import * as fs from 'fs';

@Controller('products')
@UseGuards(AuthGuard('jwt'), ThrottleGuard)
export class ProductsController {
  constructor(
    private productsService: ProductsService,
    private priceSearchService: PriceSearchService,
    private aiService: AiService,
    private categoriesService: CategoriesService,
  ) {}

  @Post()
  async create(@Request() req, @Body() createProductDto: CreateProductDto) {
    const product = await this.productsService.create(req.user.userId, createProductDto);
    this.priceSearchService.searchPrices(product.id).catch(() => {});
    return product;
  }

  @Post('with-image')
  @UseInterceptors(FileInterceptor('image', {
    storage: diskStorage({
      destination: './uploads',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + extname(file.originalname));
      },
    }),
    fileFilter: (req, file, cb) => {
      if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
        return cb(new BadRequestException('Only image files are allowed!'), false);
      }
      cb(null, true);
    },
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB
    },
  }))
  async createWithImage(
    @Request() req,
    @Body() createProductDto: CreateProductWithImageDto,
    @UploadedFile() file: any,
  ) {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }

    try {
      let productName = createProductDto.name;
      
      if (!productName) {
        const imageBase64 = await fs.promises.readFile(file.path, { encoding: 'base64' });
        productName = await this.aiService.analyzeProductImage(imageBase64);
      }

      const category = await this.categoriesService.findById(createProductDto.categoryId);
      if (!category) {
        throw new BadRequestException('Category not found');
      }
      
      const enhancedName = await this.aiService.enhanceProductName(productName, category.name);

      const product = await this.productsService.create(req.user.userId, {
        name: enhancedName,
        imageUrl: `/uploads/${file.filename}`,
        size: createProductDto.size,
        categoryId: createProductDto.categoryId,
      });

      this.priceSearchService.searchPrices(product.id).catch(() => {});
      return product;
    } catch (error) {
      await fs.promises.unlink(file.path).catch(() => {});
      throw error;
    }
  }

  @Get()
  async findByUser(@Request() req) {
    return this.productsService.findByUser(req.user.userId);
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.productsService.findById(id);
  }

  @Get(':id/price-analysis')
  async getPriceAnalysis(@Param('id') id: string) {
    const product = await this.productsService.findById(id);
    if (!product || !product.priceHistory.length) {
      throw new BadRequestException('No price data available for this product');
    }

    const priceData = product.priceHistory.map(ph => ({
      store: ph.storeName,
      price: Number(ph.price),
      currency: ph.currency,
    }));

    const analysis = await this.aiService.analyzePriceTransparency(priceData);
    return {
      product: {
        id: product.id,
        name: product.name,
        category: product.category.name,
      },
      priceAnalysis: analysis,
      priceHistory: product.priceHistory,
    };
  }

  @Post(':id/search-prices')
  @Throttle(5, 60) // 5 requests per minute
  async searchPrices(@Param('id') id: string) {
    return this.priceSearchService.searchPrices(id);
  }

  @Post(':id/add-sample-prices')
  async addSamplePrices(@Param('id') id: string) {
    return this.productsService.addSamplePrices(id);
  }
}