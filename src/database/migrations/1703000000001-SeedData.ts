import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedData1703000000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Seed countries with major e-commerce stores
    await queryRunner.query(`
      INSERT INTO "countries" ("name", "code", "currency", "ecommerceStores") VALUES
      ('United States', 'US', 'USD', '{"amazon.com", "walmart.com", "target.com", "bestbuy.com"}'),
      ('United Kingdom', 'UK', 'GBP', '{"amazon.co.uk", "argos.co.uk", "currys.co.uk", "johnlewis.com"}'),
      ('Germany', 'DE', 'EUR', '{"amazon.de", "otto.de", "zalando.de", "mediamarkt.de"}'),
      ('France', 'FR', 'EUR', '{"amazon.fr", "cdiscount.com", "fnac.com", "darty.com"}'),
      ('India', 'IN', 'INR', '{"amazon.in", "flipkart.com", "myntra.com", "snapdeal.com"}'),
      ('Canada', 'CA', 'CAD', '{"amazon.ca", "walmart.ca", "bestbuy.ca", "canadiantire.ca"}')
    `);

    // Seed categories with sizes
    await queryRunner.query(`
      INSERT INTO "categories" ("name", "description", "sizes") VALUES
      ('Electronics', 'Electronic devices and gadgets', '{"Small", "Medium", "Large", "XL"}'),
      ('Clothing', 'Apparel and fashion items', '{"XS", "S", "M", "L", "XL", "XXL"}'),
      ('Home & Garden', 'Home improvement and garden items', '{"Small", "Medium", "Large"}'),
      ('Sports & Outdoors', 'Sports equipment and outdoor gear', '{"One Size", "S", "M", "L", "XL"}'),
      ('Books', 'Books and educational materials', '{"Paperback", "Hardcover", "Digital"}'),
      ('Beauty & Health', 'Beauty and health products', '{"Travel Size", "Regular", "Large", "Family Size"}')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "categories"`);
    await queryRunner.query(`DELETE FROM "countries"`);
  }
}