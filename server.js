const express = require('express');
const cors = require('cors');
const path = require('path');
const pool = require('./database');

const app = express();
app.use(cors());
app.use(express.json());

// Servir les fichiers statiques du dossier courant
app.use(express.static(__dirname));

// Route par défaut pour servir index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// 1. GET tous les locataires
app.get('/api/tenants', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM tenants ORDER BY id');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// 2. GET paiements d'un locataire
app.get('/api/payments/:tenantId', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM payments WHERE tenant_id = $1', [req.params.tenantId]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// 3. POST enregistrer un paiement
app.post('/api/payments', async (req, res) => {
  const { tenant_id, amount, month, year, payment_date } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO payments (tenant_id, amount, month, year, payment_date) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [tenant_id, amount, month, year, payment_date]
    );
    res.json({id: result.rows[0].id});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// 4. POST ajouter un locataire
app.post('/api/tenants', async (req, res) => {
  const { name, property, property_type, monthly_rent, phone, email } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO tenants (name, property, property_type, monthly_rent, phone, email) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
      [name, property, property_type, monthly_rent, phone, email]
    );
    res.json({id: result.rows[0].id});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// 5. DELETE supprimer un locataire
app.delete('/api/tenants/:id', async (req, res) => {
  const tenantId = req.params.id;
  try {
    await pool.query('DELETE FROM payments WHERE tenant_id = $1', [tenantId]);
    await pool.query('DELETE FROM tenants WHERE id = $1', [tenantId]);
    res.json({message: 'Locataire supprimé'});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// 6. DELETE supprimer un paiement
app.delete('/api/payments/:id', async (req, res) => {
  const paymentId = req.params.id;
  try {
    const result = await pool.query('DELETE FROM payments WHERE id = $1', [paymentId]);
    if (result.rowCount === 0) {
      return res.status(404).json({error: 'Paiement non trouvé'});
    }
    res.json({message: 'Paiement supprimé'});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
