# Transparent Pricing Tool

A NestJS-based API for transparent product pricing across multiple e-commerce platforms. Users can register, select their country and category, upload product images or enter product names, and get AI-powered price comparisons.

## ✅ Key Features
- **AI-Powered Product Recognition**: Upload product images for automatic name generation and enhancement using OpenAI GPT-4 Vision.
- **Multi-Store Price Scraping**: Automated price collection from major e-commerce stores (Amazon, Walmart, Flipkart, etc.) specific to the user's country.
- **Transparent Price Analysis**: Statistical analysis of price variations, AI-generated recommendations, and historical price tracking.
- **User Management**: JWT-based authentication, secure password hashing, and country-specific configurations.
- **Secure & Scalable**: Built with NestJS, TypeScript (strict mode), PostgreSQL, and TypeORM.

## 🛠 Technology Stack
- **Framework**: NestJS with TypeScript
- **Database**: PostgreSQL with TypeORM
- **Authentication**: JWT with Passport
- **AI Integration**: OpenAI GPT-4 Vision & GPT-3.5 Turbo
- **Web Scraping**: Axios + Cheerio

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database
- OpenAI API Key (optional, for AI features)

### Installation

1. **Install Dependencies**
   ```bash
   npm install --legacy-peer-deps
   ```

2. **Database Setup**
   - Install PostgreSQL and create a database named `transparent_pricing`.
   - Alternatively, use Docker:
     ```yaml
     version: '3.8'
     services:
       postgres:
         image: postgres:15
         environment:
           POSTGRES_DB: transparent_pricing
           POSTGRES_USER: postgres
           POSTGRES_PASSWORD: password
         ports:
           - "5432:5432"
     ```

3. **Environment Configuration**
   Create a `.env` file in the root directory:
   ```env
   # Database Configuration
   DB_HOST=localhost
   DB_PORT=5432
   DB_USERNAME=postgres
   DB_PASSWORD=your_password
   DB_NAME=transparent_pricing

   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key
   JWT_EXPIRES_IN=7d

   # AI Model Configuration
   OPENAI_API_KEY=your-openai-api-key
   ```

4. **Run Migrations**
   ```bash
   npm run db:setup
   ```

### Running the Application

```bash
# development
npm run start:dev

# production mode
npm run start:prod
```

The API will be available at `http://localhost:3000`.

## 📚 API Documentation

### Authentication

#### Register User
`POST /auth/register`
```json
{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe",
  "countryId": 1
}
```

#### Login User
`POST /auth/login`
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

### Products

#### Create Product (Text)
`POST /products` (Requires Auth)
```json
{
  "name": "iPhone 15 Pro Max",
  "size": "256GB",
  "categoryId": 1
}
```

#### Create Product (Image)
`POST /products/with-image` (Requires Auth)
- Content-Type: `multipart/form-data`
- Fields: `image` (file), `size`, `categoryId`, `name` (optional)

#### Get Price Analysis
`GET /products/:id/price-analysis` (Requires Auth)
Returns price statistics, AI recommendations, and price history.

#### Trigger Price Search
`POST /products/:id/search-prices` (Requires Auth)
Triggers a background job to scrape prices from configured stores.

### Data

- `GET /countries`: List all supported countries and stores.
- `GET /categories`: List all product categories.

## 📂 Project Structure

```
src/
├── ai/                 # AI services (OpenAI integration)
├── auth/              # Authentication (JWT, strategies)
├── categories/        # Product categories management
├── countries/         # Countries and e-commerce stores
├── database/          # Migrations and data source
├── entities/          # TypeORM entities
├── price-search/      # Web scraping and price analysis
├── products/          # Product management with AI
├── users/             # User management
└── main.ts           # Application bootstrap
```

## License
Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
