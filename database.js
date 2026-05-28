const sqlite3 = require('path');
const dbPath = process.env.DB_PATH || './rentals.db';
const db = new sqlite3.Database('dbPath');

db.serialize(() => {
  // Créer les tables avec la nouvelle structure
  db.run(`
    CREATE TABLE IF NOT EXISTS tenants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      property TEXT NOT NULL,
      property_type TEXT NOT NULL,
      monthly_rent REAL NOT NULL,
      phone TEXT,
      email TEXT
    )
  `);
  
  db.run(`
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER,
      amount REAL NOT NULL,
      month INTEGER NOT NULL,
      year INTEGER NOT NULL,
      payment_date TEXT NOT NULL,
      FOREIGN KEY(tenant_id) REFERENCES tenants(id)
    )
  `);
  
  // Insérer TOUS les locataires avec leurs types
  db.run(`INSERT INTO tenants (name, property, property_type, monthly_rent) 
          VALUES 
          -- 4 Appartements
          ('NOMO Valérie', 'A-101', 'appartement', 60000),
          ('TCHOSSEM Jp', 'A-102', 'appartement', 60000),
          ('NTOUA Marie', 'B-201', 'appartement', 60000),
          ('MVOGO Ephem', 'B-202', 'appartement', 60000),
          
          -- 6 Studios
          ('IBRAHIM', 'S-01', 'studio', 40000),
          ('EBOGO Diane', 'S-02', 'studio', 40000),
          ('AWONO Joseph', 'S-03', 'studio', 40000),
          ('NDOMO Mt', 'S-04', 'studio', 40000),
          ('ATANGANA Michael', 'S-05', 'studio', 40000),
          ('EKASSI Engongo', 'S-06', 'studio', 40000),
          
          -- 7 Chambres
          ('MESSINA', 'R-01', 'bedroom', 10000),
          ('TCHMABA Wangue', 'R-02', 'bedroom', 10000),
          ('NGONO Mbe', 'R-03', 'bedroom', 10000),
          ('NGUEDIA', 'R-04', 'bedroom', 10000),
          ('EKODO Mt', 'R-05', 'bedroom', 10000),
          ('ATEBA', 'R-06', 'bedroom', 10000),
          ('NYAMSI', 'R-07', 'bedroom', 10000),
          
          -- 5 Shops
          ('NGA Jean', 'Shop-01', 'shop', 20000),
          ('NDOGMO Ernest', 'Shop-02', 'shop', 20000),
          ('MOLO Jean Marie', 'Shop-03', 'shop', 20000),
          ('TANEKEU I', 'Shop-04', 'shop', 20000),
          ('MOUMENI P', 'Shop-05', 'shop', 20000),
          
          -- 1 Kiosque
          ('OKALA Elogo', 'K-01', 'kiosque', 5000)`);
  
  console.log('✅ Base créée avec 23 locataires !');
});

module.exports = db;
