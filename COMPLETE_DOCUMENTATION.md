# Transparent Pricing Tool - Complete Documentation

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture & Technology Stack](#architecture--technology-stack)
3. [Database Schema](#database-schema)
4. [API Endpoints](#api-endpoints)
5. [Authentication & Security](#authentication--security)
6. [AI Integration](#ai-integration)
7. [Web Scraping System](#web-scraping-system)
8. [Installation & Setup](#installation--setup)
9. [Environment Configuration](#environment-configuration)
10. [Project Structure](#project-structure)
11. [Code Examples](#code-examples)
12. [Testing](#testing)
13. [Deployment](#deployment)
14. [Troubleshooting](#troubleshooting)

## 🎯 Project Overview

The Transparent Pricing Tool is a comprehensive NestJS-based API that enables users to compare product prices across multiple e-commerce platforms. It leverages AI for product recognition and provides transparent price analysis with statistical insights.

### Key Features
- **AI-Powered Product Recognition**: Upload images for automatic product identification using OpenAI GPT-4 Vision
- **Multi-Store Price Scraping**: Automated price collection from major e-commerce stores
- **Transparent Price Analysis**: Statistical analysis with AI-generated recommendations
- **User Management**: JWT-based authentication with country-specific configurations
- **Real-time Price Tracking**: Historical price data and trend analysis

## 🏗 Architecture & Technology Stack

### Backend Framework
- **NestJS**: Modern Node.js framework with TypeScript
- **TypeScript**: Strict mode enabled for type safety
- **Express**: Underlying HTTP server

### Database
- **PostgreSQL**: Primary database
- **TypeORM**: Object-Relational Mapping with migrations
- **UUID**: Primary keys for entities

### Authentication & Security
- **JWT (JSON Web Tokens)**: Stateless authentication
- **Passport.js**: Authentication middleware
- **bcrypt**: Password hashing
- **Class Validator**: Input validation

### AI & Machine Learning
- **OpenAI GPT-4 Vision**: Image analysis and product recognition
- **OpenAI GPT-3.5 Turbo**: Text enhancement and price analysis

### Web Scraping
- **Axios**: HTTP client for web requests
- **Cheerio**: Server-side jQuery for HTML parsing
- **Puppeteer**: Browser automation (available)

### File Handling
- **Multer**: File upload middleware
- **File System**: Local file storage for images

## 🗄 Database Schema

### Entities Overview

#### 1. Users Entity
```typescript
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string; // bcrypt hashed

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @ManyToOne(() => Country, { nullable: true })
  country: Country;

  @OneToMany(() => Product, product => product.user)
  products: Product[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

#### 2. Countries Entity
```typescript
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
```

#### 3. Categories Entity
```typescript
@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  name: string;

  @Column()
  description: string;

  @Column('text', { array: true })
  sizes: string[];

  @OneToMany(() => Product, product => product.category)
  products: Product[];
}
```

#### 4. Products Entity
```typescript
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
```

#### 5. Price History Entity
```typescript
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
```

### Database Relationships
- **Users ↔ Countries**: Many-to-One (Users belong to one country)
- **Users ↔ Products**: One-to-Many (Users can have multiple products)
- **Products ↔ Categories**: Many-to-One (Products belong to one category)
- **Products ↔ Price History**: One-to-Many (Products have multiple price records)

## 🔌 API Endpoints

### Authentication Endpoints

#### Register User
```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe",
  "countryId": 1
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe"
    },
    "access_token": "jwt_token"
  }
}
```

#### Login User
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

### Product Endpoints

#### Create Product (Text-based)
```http
POST /api/v1/products
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "name": "iPhone 15 Pro Max",
  "size": "256GB",
  "categoryId": 1
}
```

#### Create Product (Image-based)
```http
POST /api/v1/products/with-image
Authorization: Bearer {jwt_token}
Content-Type: multipart/form-data

Fields:
- image: [file] (required)
- size: "256GB" (required)
- categoryId: 1 (required)
- name: "iPhone 15 Pro Max" (optional)
```

#### Get User Products
```http
GET /api/v1/products
Authorization: Bearer {jwt_token}
```

#### Get Product Details
```http
GET /api/v1/products/{productId}
Authorization: Bearer {jwt_token}
```

#### Get Price Analysis
```http
GET /api/v1/products/{productId}/price-analysis
Authorization: Bearer {jwt_token}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "product": {
      "id": "uuid",
      "name": "iPhone 15 Pro Max",
      "category": "Electronics"
    },
    "priceAnalysis": {
      "averagePrice": 1199.99,
      "lowestPrice": 1099.99,
      "highestPrice": 1299.99,
      "priceVariation": 16.67,
      "recommendation": "Moderate price variation. Consider the lowest priced option for best value."
    },
    "priceHistory": [
      {
        "id": "uuid",
        "storeName": "Amazon US",
        "storeUrl": "https://amazon.com/...",
        "price": 1199.99,
        "currency": "USD",
        "isAvailable": true,
        "scannedAt": "2024-01-15T10:30:00Z"
      }
    ]
  }
}
```

#### Trigger Price Search
```http
POST /api/v1/products/{productId}/search-prices
Authorization: Bearer {jwt_token}
```

### Data Endpoints

#### Get Countries
```http
GET /api/v1/countries
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "United States",
      "code": "US",
      "currency": "USD",
      "ecommerceStores": ["amazon.com", "walmart.com", "target.com", "bestbuy.com"]
    }
  ]
}
```

#### Get Categories
```http
GET /api/v1/categories
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Electronics",
      "description": "Electronic devices and gadgets",
      "sizes": ["Small", "Medium", "Large", "XL"]
    }
  ]
}
```

## 🔐 Authentication & Security

### JWT Implementation
- **Strategy**: JWT with Passport.js
- **Token Expiry**: 7 days (configurable)
- **Secret**: Environment variable `JWT_SECRET`

### Password Security
- **Hashing**: bcrypt with salt rounds
- **Minimum Length**: 6 characters
- **Validation**: Class-validator decorators

### Input Validation
```typescript
export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsNumber()
  countryId: number;
}
```

### CORS Configuration
```typescript
app.enableCors({
  origin: ['http://localhost:3001', 'http://localhost:3002', 'http://localhost:3003'],
  credentials: true,
});
```

## 🤖 AI Integration

### OpenAI Services

#### Image Analysis
```typescript
async analyzeProductImage(imageBase64: string): Promise<string> {
  const response = await this.openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{
      role: 'user',
      content: [{
        type: 'text',
        text: 'Analyze this product image and provide a detailed product name...'
      }, {
        type: 'image_url',
        image_url: { url: `data:image/jpeg;base64,${imageBase64}` }
      }]
    }],
    max_tokens: 150,
  });
  return response.choices[0]?.message?.content || 'Unknown product';
}
```

#### Product Name Enhancement
```typescript
async enhanceProductName(productName: string, category: string): Promise<string> {
  const response = await this.openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [{
      role: 'system',
      content: 'You are a product search optimization expert...'
    }, {
      role: 'user',
      content: `Enhance this product name for better e-commerce search results...`
    }],
    max_tokens: 100,
  });
  return response.choices[0]?.message?.content || productName;
}
```

#### Price Analysis
```typescript
async analyzePriceTransparency(priceData: Array<{store: string; price: number; currency: string}>): Promise<{
  averagePrice: number;
  lowestPrice: number;
  highestPrice: number;
  priceVariation: number;
  recommendation: string;
}> {
  // Statistical analysis implementation
  const prices = priceData.map(item => item.price);
  const averagePrice = prices.reduce((sum, price) => sum + price, 0) / prices.length;
  const lowestPrice = Math.min(...prices);
  const highestPrice = Math.max(...prices);
  const priceVariation = ((highestPrice - lowestPrice) / averagePrice) * 100;
  
  // AI-generated recommendations based on variation
  let recommendation = '';
  if (priceVariation < 10) {
    recommendation = 'Prices are fairly consistent across stores...';
  } else if (priceVariation < 25) {
    recommendation = 'Moderate price variation. Consider the lowest priced option...';
  } else {
    recommendation = 'Significant price variation detected...';
  }
  
  return { averagePrice, lowestPrice, highestPrice, priceVariation, recommendation };
}
```

## 🕷 Web Scraping System

### Store Configuration
```typescript
private buildSearchUrl(store: string, productName: string): string {
  const encodedName = encodeURIComponent(productName);
  
  const searchPatterns: Record<string, string> = {
    'amazon.com': `https://www.amazon.com/s?k=${encodedName}`,
    'amazon.co.uk': `https://www.amazon.co.uk/s?k=${encodedName}`,
    'walmart.com': `https://www.walmart.com/search?q=${encodedName}`,
    'flipkart.com': `https://www.flipkart.com/search?q=${encodedName}`,
  };
  
  return searchPatterns[store] || `https://${store}/search?q=${encodedName}`;
}
```

### Price Extraction
```typescript
private extractPrice($: cheerio.CheerioAPI, store: string): number {
  const priceSelectors: Record<string, string[]> = {
    'amazon.com': ['.a-price-whole', '.a-offscreen', '.a-price .a-offscreen'],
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
```

### Supported E-commerce Stores

#### By Country
- **United States**: Amazon US, Walmart, Target, Best Buy
- **United Kingdom**: Amazon UK, Argos, Currys, John Lewis
- **Germany**: Amazon DE, Otto, Zalando, MediaMarkt
- **France**: Amazon FR, Cdiscount, Fnac, Darty
- **India**: Amazon IN, Flipkart, Myntra, Snapdeal
- **Canada**: Amazon CA, Walmart CA, Best Buy CA, Canadian Tire

## ⚙️ Installation & Setup

### Prerequisites
```bash
# Required software
Node.js 18+
PostgreSQL 13+
npm or yarn
```

### Step-by-Step Installation

1. **Clone Repository**
```bash
git clone <repository-url>
cd price-transparent-backend-
```

2. **Install Dependencies**
```bash
npm install --legacy-peer-deps
```

3. **Database Setup**
```bash
# Option 1: Local PostgreSQL
createdb transparent_pricing

# Option 2: Docker
docker run --name postgres-db \
  -e POSTGRES_DB=transparent_pricing \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 -d postgres:15
```

4. **Environment Configuration**
```bash
cp .env.example .env
# Edit .env with your configuration
```

5. **Database Migration**
```bash
npm run db:setup
```

6. **Start Application**
```bash
# Development
npm run start:dev

# Production
npm run build
npm run start:prod
```

## 🔧 Environment Configuration

### Required Environment Variables
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_NAME=transparent_pricing

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters
JWT_EXPIRES_IN=7d

# AI Model Configuration
OPENAI_API_KEY=sk-your-openai-api-key

# Application Configuration
PORT=3000
NODE_ENV=development

# Scraping Configuration (Optional)
USER_AGENT=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36
SCRAPE_TIMEOUT=10000
```

### Optional Configuration
```env
# File Upload
MAX_FILE_SIZE=5242880  # 5MB
UPLOAD_PATH=./uploads

# Rate Limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=10

# Logging
LOG_LEVEL=debug
```

## 📁 Project Structure

```
src/
├── ai/                          # AI Services
│   ├── ai.module.ts            # AI module configuration
│   └── ai.service.ts           # OpenAI integration service
├── auth/                       # Authentication
│   ├── dto/                    # Data Transfer Objects
│   │   ├── login.dto.ts       # Login validation
│   │   └── register.dto.ts    # Registration validation
│   ├── auth.controller.ts     # Auth endpoints
│   ├── auth.module.ts         # Auth module
│   ├── auth.service.ts        # Auth business logic
│   ├── jwt.strategy.ts        # JWT strategy
│   └── local.strategy.ts      # Local auth strategy
├── categories/                 # Product Categories
│   ├── categories.controller.ts
│   ├── categories.module.ts
│   └── categories.service.ts
├── common/                     # Shared Components
│   ├── decorators/            # Custom decorators
│   ├── filters/               # Exception filters
│   ├── guards/                # Route guards
│   └── interceptors/          # Response interceptors
├── countries/                  # Countries & Stores
│   ├── countries.controller.ts
│   ├── countries.module.ts
│   └── countries.service.ts
├── database/                   # Database Configuration
│   ├── migrations/            # TypeORM migrations
│   └── data-source.ts         # Database connection
├── entities/                   # TypeORM Entities
│   ├── category.entity.ts
│   ├── country.entity.ts
│   ├── price-history.entity.ts
│   ├── product.entity.ts
│   └── user.entity.ts
├── price-search/              # Web Scraping
│   ├── price-search.module.ts
│   └── price-search.service.ts
├── products/                   # Product Management
│   ├── dto/
│   ├── products.controller.ts
│   ├── products.module.ts
│   └── products.service.ts
├── users/                      # User Management
│   ├── users.controller.ts
│   ├── users.module.ts
│   └── users.service.ts
├── app.controller.ts          # Root controller
├── app.module.ts              # Root module
├── app.service.ts             # Root service
└── main.ts                    # Application bootstrap
```

## 💻 Code Examples

### Creating a Product with Image
```typescript
// Frontend JavaScript example
const formData = new FormData();
formData.append('image', fileInput.files[0]);
formData.append('size', '256GB');
formData.append('categoryId', '1');
formData.append('name', 'iPhone 15 Pro Max'); // optional

const response = await fetch('/api/v1/products/with-image', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  },
  body: formData
});

const result = await response.json();
```

### Price Analysis Integration
```typescript
// Get price analysis for a product
const getPriceAnalysis = async (productId: string) => {
  const response = await fetch(`/api/v1/products/${productId}/price-analysis`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
  
  const data = await response.json();
  
  console.log('Average Price:', data.priceAnalysis.averagePrice);
  console.log('Price Variation:', data.priceAnalysis.priceVariation + '%');
  console.log('Recommendation:', data.priceAnalysis.recommendation);
};
```

### Custom Middleware Example
```typescript
// Throttle decorator usage
@Controller('products')
@UseGuards(AuthGuard('jwt'))
export class ProductsController {
  
  @Post(':id/search-prices')
  @UseGuards(ThrottleGuard)
  @Throttle(1, 60) // 1 request per minute
  async searchPrices(@Param('id') id: string) {
    return this.priceSearchService.searchPrices(id);
  }
}
```

## 🧪 Testing

### Available Test Scripts
```bash
# Unit tests
npm run test

# Watch mode
npm run test:watch

# Coverage report
npm run test:cov

# E2E tests
npm run test:e2e

# Debug tests
npm run test:debug
```

### Test Configuration
```json
{
  "jest": {
    "moduleFileExtensions": ["js", "json", "ts"],
    "rootDir": "src",
    "testRegex": ".*\\.spec\\.ts$",
    "transform": {
      "^.+\\.(t|j)s$": "ts-jest"
    },
    "collectCoverageFrom": ["**/*.(t|j)s"],
    "coverageDirectory": "../coverage",
    "testEnvironment": "node"
  }
}
```

### Sample Test
```typescript
describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AuthService],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
```

## 🚀 Deployment

### Production Build
```bash
# Build the application
npm run build

# Start production server
npm run start:prod
```

### Docker Deployment
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["npm", "run", "start:prod"]
```

### Environment Setup
```bash
# Production environment variables
NODE_ENV=production
PORT=3000
DB_HOST=your-production-db-host
JWT_SECRET=your-production-jwt-secret
OPENAI_API_KEY=your-production-openai-key
```

### Database Migration in Production
```bash
# Run migrations
npm run migration:run

# Revert if needed
npm run migration:revert
```

## 🔧 Troubleshooting

### Common Issues

#### Database Connection Issues
```bash
# Test database connection
npm run db:test

# Check PostgreSQL service
sudo systemctl status postgresql

# Reset database
npm run db:reset
```

#### OpenAI API Issues
```typescript
// Check API key configuration
console.log('OpenAI API Key:', process.env.OPENAI_API_KEY?.substring(0, 10) + '...');

// Handle API errors
try {
  const result = await this.aiService.analyzeProductImage(imageBase64);
} catch (error) {
  if (error.status === 401) {
    throw new Error('Invalid OpenAI API key');
  }
  throw error;
}
```

#### File Upload Issues
```bash
# Check upload directory permissions
chmod 755 uploads/

# Check file size limits
# Increase in main.ts if needed
app.use(express.json({ limit: '10mb' }));
```

#### Scraping Issues
```typescript
// Add retry logic
private async scrapeWithRetry(url: string, retries = 3): Promise<any> {
  for (let i = 0; i < retries; i++) {
    try {
      return await this.scrapeStore(url);
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}
```

### Performance Optimization

#### Database Indexing
```sql
-- Add indexes for better performance
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_price_history_store ON price_history(storeName);
CREATE INDEX idx_price_history_scanned_at ON price_history(scannedAt);
```

#### Caching Strategy
```typescript
// Implement Redis caching for price data
@Injectable()
export class CacheService {
  async getCachedPrices(productId: string): Promise<PriceHistory[]> {
    const cached = await this.redis.get(`prices:${productId}`);
    return cached ? JSON.parse(cached) : null;
  }
  
  async setCachedPrices(productId: string, prices: PriceHistory[]): Promise<void> {
    await this.redis.setex(`prices:${productId}`, 3600, JSON.stringify(prices));
  }
}
```

### Monitoring & Logging

#### Application Logging
```typescript
// Enhanced logging configuration
const app = await NestFactory.create(AppModule, {
  logger: ['error', 'warn', 'log', 'debug', 'verbose'],
});

// Custom logger
@Injectable()
export class CustomLogger extends Logger {
  log(message: string, context?: string) {
    super.log(`[${new Date().toISOString()}] ${message}`, context);
  }
}
```

#### Health Check Endpoint
```typescript
@Controller('health')
export class HealthController {
  @Get()
  async check() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    };
  }
}
```

---

## 📞 Support & Maintenance

### Regular Maintenance Tasks
1. **Database Cleanup**: Remove old price history records
2. **Log Rotation**: Manage application logs
3. **Security Updates**: Keep dependencies updated
4. **Performance Monitoring**: Track API response times
5. **Backup Strategy**: Regular database backups

### Scaling Considerations
- **Horizontal Scaling**: Load balancer with multiple instances
- **Database Scaling**: Read replicas for price history queries
- **Caching Layer**: Redis for frequently accessed data
- **Queue System**: Background job processing for price scraping

This documentation provides a comprehensive overview of the Transparent Pricing Tool. For specific implementation details or advanced configurations, refer to the individual service files and their respective documentation.