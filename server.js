require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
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
// Inscription (créer un compte)
app.post('/api/register', async (req, res) => {
  const { email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(
    'INSERT INTO users (email, password) VALUES ($1, $2) RETURNING id, email',
    [email, hashedPassword]
  );
  res.status(201).json(result.rows[0]);
});
// Connexion (login)
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = result.rows[0];

  if (!user) {
    return res.status(401).json({ error: "Email ou mot de passe incorrect" });
  }

  const motDePasseValide = await bcrypt.compare(password, user.password);
  if (!motDePasseValide) {
    return res.status(401).json({ error: "Email ou mot de passe incorrect" });
  }

  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token });
});
// Middleware : vérifie le token avant d'autoriser l'accès
function verifierToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: "Accès refusé, token manquant" });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: "Token invalide" });
    }
    req.userId = decoded.userId;
    next();
  });
}
// GET tous les contacts
app.get('/api/contacts', async (req, res) => {
  const result = await pool.query('SELECT * FROM contacts ORDER BY id');
  res.json(result.rows);
});
// POST ajouter un contact
app.post('/api/contacts', verifierToken, async (req, res) => {
  const { nom, telephone } = req.body;
  const result = await pool.query(
    'INSERT INTO contacts (nom, telephone) VALUES ($1, $2) RETURNING *',
    [nom, telephone]
  );
  console.log("📩 Nouveau contact ajouté :", result.rows[0]);
  res.status(201).json(result.rows[0]);
});
// DELETE supprimer un contact
app.delete('/api/contacts/:id', verifierToken, async (req, res) => {
  const id = Number(req.params.id);
  await pool.query('DELETE FROM contacts WHERE id = $1', [id]);
  console.log("🗑️ Contact supprimé, id :", id);
  res.status(204).send();
});
app.listen(PORT, () => {
  console.log(`Serveur backend lancé sur http://localhost:${PORT}`);
});
