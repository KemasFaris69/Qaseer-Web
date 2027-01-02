-- Skema database Qaseer (MySQL / MariaDB XAMPP). Dijalankan otomatis oleh `npm run db:reset`.
-- Uang disimpan sebagai bilangan bulat Rupiah, waktu disimpan dalam UTC.

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS notifications, journal_lines, journals, expenses, accounts, payments, shifts,
  order_items, orders, gr_items, goods_receipts, po_items, purchase_orders, suppliers, stock_movements,
  recipe_items, ingredients, menu_items, categories, dining_tables, areas, settings,
  users, role_permissions, roles;
SET FOREIGN_KEY_CHECKS = 1;

-- ===== Akses (RBAC) =====
CREATE TABLE roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description VARCHAR(255) NOT NULL DEFAULT '',
  is_system TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE role_permissions (
  role_id INT NOT NULL,
  permission VARCHAR(50) NOT NULL,
  PRIMARY KEY (role_id, permission),
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
);

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role_id INT NOT NULL,
  photo_url VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  must_change_password TINYINT(1) NOT NULL DEFAULT 0,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- ===== Pengaturan outlet (satu baris) =====
CREATE TABLE settings (
  id INT PRIMARY KEY,
  outlet_name VARCHAR(100) NOT NULL,
  address VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  lat DECIMAL(10,7) NULL,
  lng DECIMAL(10,7) NULL,
  tax_percent DECIMAL(5,2) NOT NULL DEFAULT 10,
  service_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  pay_cash TINYINT(1) NOT NULL DEFAULT 1,
  pay_qris TINYINT(1) NOT NULL DEFAULT 1,
  pay_card TINYINT(1) NOT NULL DEFAULT 1,
  pay_transfer TINYINT(1) NOT NULL DEFAULT 0,
  qris_image_url VARCHAR(255) NULL,
  kitchen_wait_minutes INT NOT NULL DEFAULT 15
);

-- ===== Meja =====
CREATE TABLE areas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  sort_order INT NOT NULL DEFAULT 1
);

CREATE TABLE dining_tables (
  id INT AUTO_INCREMENT PRIMARY KEY,
  area_id INT NOT NULL,
  number VARCHAR(10) NOT NULL UNIQUE,
  capacity INT NOT NULL,
  status ENUM('AVAILABLE','OCCUPIED','NEEDS_CLEANING','RESERVED') NOT NULL DEFAULT 'AVAILABLE',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  guests INT NULL,
  opened_at DATETIME NULL,
  FOREIGN KEY (area_id) REFERENCES areas(id)
);

-- ===== Menu & resep =====
CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  sort_order INT NOT NULL DEFAULT 1
);

CREATE TABLE menu_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  name VARCHAR(100) NOT NULL UNIQUE,
  price INT NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  photo_url VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE ingredients (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sku VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL UNIQUE,
  unit ENUM('g','kg','ml','l','pcs') NOT NULL,
  stock DECIMAL(12,3) NOT NULL DEFAULT 0,
  min_stock DECIMAL(12,3) NOT NULL DEFAULT 0,
  cost DECIMAL(12,2) NOT NULL DEFAULT 0
);

CREATE TABLE recipe_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  menu_item_id INT NOT NULL,
  ingredient_id INT NOT NULL,
  qty DECIMAL(12,3) NOT NULL,
  UNIQUE (menu_item_id, ingredient_id),
  FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE,
  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

CREATE TABLE stock_movements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ingredient_id INT NOT NULL,
  type ENUM('SALE','PURCHASE','ADJUSTMENT_IN','ADJUSTMENT_OUT') NOT NULL,
  qty DECIMAL(12,3) NOT NULL,
  balance_after DECIMAL(12,3) NOT NULL,
  unit_cost DECIMAL(12,2) NOT NULL,
  ref_type VARCHAR(30) NULL,
  ref_id INT NULL,
  reason VARCHAR(255) NOT NULL DEFAULT '',
  user_id INT NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

-- ===== Purchasing =====
CREATE TABLE suppliers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  contact_name VARCHAR(100) NOT NULL DEFAULT '',
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(150) NOT NULL DEFAULT '',
  address VARCHAR(255) NOT NULL,
  lat DECIMAL(10,7) NOT NULL,
  lng DECIMAL(10,7) NOT NULL,
  notes VARCHAR(255) NOT NULL DEFAULT ''
);

CREATE TABLE purchase_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  supplier_id INT NOT NULL,
  status ENUM('DRAFT','SUBMITTED','APPROVED','REJECTED','PARTIALLY_RECEIVED','RECEIVED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  payment_term ENUM('CASH','CREDIT') NOT NULL DEFAULT 'CASH',
  expected_date DATE NULL,
  total INT NOT NULL DEFAULT 0,
  notes VARCHAR(255) NOT NULL DEFAULT '',
  created_by INT NOT NULL,
  approved_by INT NULL,
  approved_at DATETIME NULL,
  reject_reason VARCHAR(255) NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE po_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  po_id INT NOT NULL,
  ingredient_id INT NOT NULL,
  qty DECIMAL(12,3) NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  received_qty DECIMAL(12,3) NOT NULL DEFAULT 0,
  FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

CREATE TABLE goods_receipts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  po_id INT NOT NULL,
  received_by INT NOT NULL,
  photo_urls TEXT NOT NULL, -- array JSON, minimal satu foto surat jalan
  notes VARCHAR(255) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL,
  FOREIGN KEY (po_id) REFERENCES purchase_orders(id)
);

CREATE TABLE gr_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  receipt_id INT NOT NULL,
  po_item_id INT NOT NULL,
  qty DECIMAL(12,3) NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  FOREIGN KEY (receipt_id) REFERENCES goods_receipts(id) ON DELETE CASCADE,
  FOREIGN KEY (po_item_id) REFERENCES po_items(id)
);

-- ===== Pesanan & pembayaran =====
CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  type ENUM('DINE_IN','TAKEAWAY') NOT NULL,
  table_id INT NULL,
  customer_name VARCHAR(100) NOT NULL DEFAULT '',
  pax INT NOT NULL DEFAULT 1,
  status ENUM('ACTIVE','PAID','CANCELLED') NOT NULL DEFAULT 'ACTIVE',
  waiter_id INT NOT NULL,
  subtotal INT NOT NULL DEFAULT 0,
  service INT NOT NULL DEFAULT 0,
  tax INT NOT NULL DEFAULT 0,
  total INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  paid_at DATETIME NULL,
  FOREIGN KEY (table_id) REFERENCES dining_tables(id),
  FOREIGN KEY (waiter_id) REFERENCES users(id)
);

CREATE TABLE order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  menu_item_id INT NOT NULL,
  name VARCHAR(100) NOT NULL, -- nama & harga disalin saat dipesan
  qty INT NOT NULL,
  unit_price INT NOT NULL,
  note VARCHAR(255) NOT NULL DEFAULT '',
  status ENUM('QUEUED','COOKING','READY','SERVED','VOID') NOT NULL DEFAULT 'QUEUED',
  void_reason VARCHAR(255) NULL,
  voided_by INT NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
);

CREATE TABLE shifts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cashier_id INT NOT NULL,
  opening_cash INT NOT NULL,
  expected_cash INT NULL,
  closing_cash INT NULL,
  difference INT NULL,
  opened_at DATETIME NOT NULL,
  closed_at DATETIME NULL,
  FOREIGN KEY (cashier_id) REFERENCES users(id)
);

CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  order_id INT NOT NULL,
  shift_id INT NOT NULL,
  cashier_id INT NOT NULL,
  method ENUM('CASH','QRIS','CARD','TRANSFER') NOT NULL,
  amount INT NOT NULL,
  paid_amount INT NOT NULL,
  change_amount INT NOT NULL DEFAULT 0,
  reference VARCHAR(100) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (shift_id) REFERENCES shifts(id),
  FOREIGN KEY (cashier_id) REFERENCES users(id)
);

-- ===== Keuangan =====
CREATE TABLE accounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  type ENUM('ASSET','LIABILITY','EQUITY','REVENUE','COGS','EXPENSE') NOT NULL,
  is_system TINYINT(1) NOT NULL DEFAULT 0
);

CREATE TABLE journals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  description VARCHAR(255) NOT NULL,
  source_type ENUM('SALE','PURCHASE','EXPENSE','MANUAL') NOT NULL,
  source_id INT NULL,
  created_by INT NULL,
  created_at DATETIME NOT NULL
);

CREATE TABLE journal_lines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  journal_id INT NOT NULL,
  account_code VARCHAR(10) NOT NULL,
  debit INT NOT NULL DEFAULT 0,
  credit INT NOT NULL DEFAULT 0,
  FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE,
  FOREIGN KEY (account_code) REFERENCES accounts(code)
);

CREATE TABLE expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  category VARCHAR(50) NOT NULL,
  account_code VARCHAR(10) NOT NULL,
  amount INT NOT NULL,
  notes VARCHAR(255) NOT NULL,
  photo_url VARCHAR(255) NULL,
  created_by INT NOT NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (account_code) REFERENCES accounts(code)
);

-- ===== Notifikasi (satu baris per penerima) =====
CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type VARCHAR(30) NOT NULL,
  title VARCHAR(100) NOT NULL,
  body VARCHAR(255) NOT NULL,
  ref_id INT NULL,
  read_at DATETIME NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_orders_status ON orders(status, created_at);
CREATE INDEX idx_payments_created ON payments(created_at);
CREATE INDEX idx_movements_ingredient ON stock_movements(ingredient_id, created_at);
CREATE INDEX idx_journals_date ON journals(date);
CREATE INDEX idx_notifications_user ON notifications(user_id, created_at);
