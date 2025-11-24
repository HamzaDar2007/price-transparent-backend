const { Client } = require('pg');
require('dotenv').config();

async function createDatabase() {
  // Connect to default postgres database first
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    user: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    database: 'postgres', // Connect to default database
  });

  try {
    await client.connect();
    
    // Check if database exists
    const result = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [process.env.DB_NAME || 'transparent_pricing']
    );
    
    if (result.rows.length === 0) {
      // Create database
      await client.query(`CREATE DATABASE "${process.env.DB_NAME || 'transparent_pricing'}"`);
      console.log('✅ Database created successfully!');
    } else {
      console.log('✅ Database already exists!');
    }
    
    await client.end();
  } catch (error) {
    console.error('❌ Failed to create database:', error.message);
    process.exit(1);
  }
}

createDatabase();