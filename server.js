const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('.')); // Serve frontend files

// 1. GET tous les locataires
app.get('/api/tenants', (req, res) => {
  db.all('SELECT * FROM tenants', (err, rows) => {
    res.json(rows);
  });
});

// 2. GET paiements d'un locataire
app.get('/api/payments/:tenantId', (req, res) => {
  db.all('SELECT * FROM payments WHERE tenant_id = ?', 
    [req.params.tenantId], (err, rows) => {
    res.json(rows);
  });
});

// 3. POST enregistrer un paiement (CELLE QUI MANQUAIT)
app.post('/api/payments', (req, res) => {
  const { tenant_id, amount, month, year, payment_date } = req.body;
  db.run(`INSERT INTO payments (tenant_id, amount, month, year, payment_date)
          VALUES (?, ?, ?, ?, ?)`,
    [tenant_id, amount, month, year, payment_date], function(err) {
    if (err) {
      console.error(err);
      return res.status(500).json({error: err.message});
    }
    res.json({id: this.lastID});
  });
});

// 4. POST ajouter un locataire
app.post('/api/tenants', (req, res) => {
  const { name, property, property_type, monthly_rent, phone, email } = req.body;
  db.run(`INSERT INTO tenants (name, property, property_type, monthly_rent, phone, email)
          VALUES (?, ?, ?, ?, ?, ?)`,
    [name, property, property_type, monthly_rent, phone, email], function(err) {
    if (err) return res.status(500).json({error: err.message});
    res.json({id: this.lastID});
  });
});

// 5. DELETE supprimer un locataire
app.delete('/api/tenants/:id', (req, res) => {
    const tenantId = req.params.id;
    
    db.run('DELETE FROM payments WHERE tenant_id = ?', [tenantId], (err) => {
        if (err) return res.status(500).json({error: err.message});
        
        db.run('DELETE FROM tenants WHERE id = ?', [tenantId], (err) => {
            if (err) return res.status(500).json({error: err.message});
            res.json({message: 'Locataire supprimé'});
        });
    });
});

// 6. DELETE supprimer un paiement
app.delete('/api/payments/:id', (req, res) => {
    const paymentId = req.params.id;
    
    db.run('DELETE FROM payments WHERE id = ?', [paymentId], function(err) {
        if (err) {
            console.error(err);
            return res.status(500).json({error: err.message});
        }
        if (this.changes === 0) {
            return res.status(404).json({error: 'Paiement non trouvé'});
        }
        res.json({message: 'Paiement supprimé'});
    });
});

app.listen(3000, () => {
  console.log('Server running at http://localhost:3000');
});