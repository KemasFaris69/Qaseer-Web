import { one, update } from '../db.js';
import { conflict, notFound } from '../utils/http.js';

export async function openTable(conn, tableId, guests, now) {
  const table = await one(
    'SELECT * FROM dining_tables WHERE id = ? FOR UPDATE',
    [tableId],
    conn
  );

  if (!table || !table.isActive) throw notFound('Meja');

  if (table.status !== 'AVAILABLE') {
    throw conflict(`Meja ${table.number} tidak tersedia`);
  }

  await update('dining_tables', table.id, {
    status: 'OCCUPIED',
    guests,
    opened_at: now
  }, conn);
}

export async function cleanTable(conn, tableId) {
  const table = await one(
    'SELECT * FROM dining_tables WHERE id = ? FOR UPDATE',
    [tableId],
    conn
  );

  if (!table) throw notFound('Meja');

  if (table.status !== 'NEEDS_CLEANING') {
    throw conflict(`Meja ${table.number} tidak perlu dibersihkan`);
  }

  await update('dining_tables', table.id, {
    status: 'AVAILABLE',
    guests: null,
    opened_at: null
  }, conn);
}