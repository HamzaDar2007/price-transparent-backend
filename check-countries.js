const { Client } = require('pg');

async function checkCountries() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: 'postgres',
    database: 'transparent_pricing',
  });

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Check if countries table exists
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'countries'
      );
    `);
    
    console.log('Countries table exists:', tableCheck.rows[0].exists);

    if (tableCheck.rows[0].exists) {
      // Check countries data
      const countriesResult = await client.query('SELECT * FROM countries');
      console.log('Countries count:', countriesResult.rows.length);
      console.log('Countries:', countriesResult.rows);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

checkCountries();