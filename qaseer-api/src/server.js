import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';
import { requireAuth } from './middleware/auth.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const blockedRoles = new Set(['kasir', 'pelayan']);

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'connected' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ message: 'Email dan password wajib diisi' });
  }

  const [rows] = await pool.query(
    'SELECT id, email, name, role, is_active, password_hash FROM users WHERE email = ? LIMIT 1',
    [String(email).trim().toLowerCase()]
  );

  const user = rows[0];
  if (!user) {
    return res.status(401).json({ message: 'Email atau password salah' });
  }

  if (!user.is_active) {
    return res.status(403).json({ message: 'Akun nonaktif' });
  }

  if (blockedRoles.has(String(user.role).toLowerCase())) {
    return res.status(403).json({ message: 'Role ini hanya untuk aplikasi mobile' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ message: 'Email atau password salah' });
  }

  const payload = { id: user.id, email: user.email, name: user.name, role: user.role };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '12h' });

  return res.json({ token, user: payload });
});

app.get('/api/dashboard', requireAuth, async (req, res) => {
  res.json({
    role: req.user.role,
    user: req.user,
    kpi: {
      revenue7d: 0,
      ordersToday: 0,
      lowStockCount: 0,
      pendingPoCount: 0,
    },
    series7d: [],
    topMenu: [],
    lowStock: [],
    pendingPo: [],
  });
});

app.listen(port, () => {
  console.log(`Qaseer API running on http://localhost:${port}`);
});