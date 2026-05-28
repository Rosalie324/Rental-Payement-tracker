const { Pool } = require('pg');

const pool = new Pool({
  host: 'aws-0-eu-west-1.pooler.supabase.com',  // ← Celle qui fonctionne !
  port: 5432,
  database: 'postgres',
  user: 'postgres',
  password: 'Rosalie27God<3',
  ssl: { rejectUnauthorized: false }
});

async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS tenants (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        property TEXT NOT NULL,
        property_type TEXT NOT NULL,
        monthly_rent REAL NOT NULL,
        phone TEXT,
        email TEXT
      )
    `);
    
    await client.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id SERIAL PRIMARY KEY,
        tenant_id INTEGER REFERENCES tenants(id) ON DELETE CASCADE,
        amount REAL NOT NULL,
        month INTEGER NOT NULL,
        year INTEGER NOT NULL,
        payment_date TEXT NOT NULL
      )
    `);
    
    const result = await client.query('SELECT COUNT(*) FROM tenants');
    const count = parseInt(result.rows[0].count);
    
    if (count === 0) {
      await client.query(`
        INSERT INTO tenants (name, property, property_type, monthly_rent) VALUES 
        ('NOMO Valérie', 'A-101', 'appartement', 60000),
        ('TCHOSSEM Jp', 'A-102', 'appartement', 60000),
        ('NTOUA Marie', 'B-201', 'appartement', 60000),
        ('MVOGO Ephem', 'B-202', 'appartement', 60000),
        ('IBRAHIM', 'S-01', 'studio', 40000),
        ('EBOGO Diane', 'S-02', 'studio', 40000),
        ('AWONO Joseph', 'S-03', 'studio', 40000),
        ('NDOMO Mt', 'S-04', 'studio', 40000),
        ('ATANGANA Michael', 'S-05', 'studio', 40000),
        ('EKASSI Engongo', 'S-06', 'studio', 40000),
        ('MESSINA', 'R-01', 'bedroom', 10000),
        ('TCHMABA Wangue', 'R-02', 'bedroom', 10000),
        ('NGONO Mbe', 'R-03', 'bedroom', 10000),
        ('NGUEDIA', 'R-04', 'bedroom', 10000),
        ('EKODO Mt', 'R-05', 'bedroom', 10000),
        ('ATEBA', 'R-06', 'bedroom', 10000),
        ('NYAMSI', 'R-07', 'bedroom', 10000),
        ('NGA Jean', 'Shop-01', 'shop', 20000),
        ('NDOGMO Ernest', 'Shop-02', 'shop', 20000),
        ('MOLO Jean Marie', 'Shop-03', 'shop', 20000),
        ('TANEKEU I', 'Shop-04', 'shop', 20000),
        ('MOUMENI P', 'Shop-05', 'shop', 20000),
        ('OKALA Elogo', 'K-01', 'kiosque', 5000)
      `);
      console.log('✅ 23 locataires insérés dans Supabase !');
    } else {
      console.log(`✅ ${count} locataires déjà présents`);
    }
    
    console.log('✅ Base de données Supabase connectée avec succès !');
  } catch (err) {
    console.error('❌ Erreur détaillée:', err.message);
  } finally {
    client.release();
  }
}

initDatabase();
module.exports = pool;
