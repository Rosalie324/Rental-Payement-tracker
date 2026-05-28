const db = require('./database');

db.all("SELECT * FROM tenants", (err, rows) => {
  console.log("Locataires:", rows);
  db.close();
});