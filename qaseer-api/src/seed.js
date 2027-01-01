import bcrypt from 'bcryptjs';
import { pool } from './db.js';

const passwordHash = await bcrypt.hash('password123', 10);

const demoUsers = [
  ['owner@qaseer.id', 'Owner Qaseer', 'owner', 1],
  ['manager@qaseer.id', 'Manager Qaseer', 'manager', 1],
  ['gudang@qaseer.id', 'Gudang Qaseer', 'gudang', 1],
  ['akuntan@qaseer.id', 'Akuntan Qaseer', 'akuntan', 1],
  ['kasir@qaseer.id', 'Kasir Mobile', 'kasir', 1],
  ['tono@qaseer.id', 'Tono Pelayan', 'pelayan', 0],
];

async function runSeed() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(150) NOT NULL UNIQUE,
      name VARCHAR(120) NOT NULL,
      role VARCHAR(50) NOT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  for (const [email, name, role, isActive] of demoUsers) {
    await pool.query(
      `INSERT INTO users (email, name, role, is_active, password_hash)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), role = VALUES(role), is_active = VALUES(is_active)`,
      [email, name, role, isActive, passwordHash]
    );
  }

  console.log('Seed users selesai.');
  await pool.end();
}

runSeed().catch((err) => {
  console.error('Seed gagal:', err);
  process.exit(1);
});