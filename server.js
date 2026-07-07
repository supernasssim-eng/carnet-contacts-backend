require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const app = express();
const PORT = 3001;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Middlewares
app.use(cors());
app.use(express.json());

// Route de test
app.get('/', (req, res) => {
  res.send('API Carnet de contacts en ligne 🚀');
});

// GET tous les contacts
app.get('/api/contacts', async (req, res) => {
  const result = await pool.query('SELECT * FROM contacts ORDER BY id');
  res.json(result.rows);
});
// POST ajouter un contact
app.post('/api/contacts', async (req, res) => {
  const { nom, telephone } = req.body;
  const result = await pool.query(
    'INSERT INTO contacts (nom, telephone) VALUES ($1, $2) RETURNING *',
    [nom, telephone]
  );
  console.log("📩 Nouveau contact ajouté :", result.rows[0]);
  res.status(201).json(result.rows[0]);
});
// DELETE supprimer un contact
app.delete('/api/contacts/:id', async (req, res) => {
  const id = Number(req.params.id);
  await pool.query('DELETE FROM contacts WHERE id = $1', [id]);
  console.log("🗑️ Contact supprimé, id :", id);
  res.status(204).send();
});
app.listen(PORT, () => {
  console.log(`Serveur backend lancé sur http://localhost:${PORT}`);
});
