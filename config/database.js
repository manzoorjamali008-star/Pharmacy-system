// config/database.js
// Database configuration aur initialization

const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'pharmacy.db');

const db = new Database(DB_PATH);

// Performance settings
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('synchronous = NORMAL');

// ========================
// TABLES BANAO
// ========================
db.exec(`

  CREATE TABLE IF NOT EXISTS medicines (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT    NOT NULL,
    generic_name    TEXT,
    category        TEXT,
    batch_number    TEXT,
    expiry_date     TEXT,
    purchase_price  REAL    NOT NULL DEFAULT 0,
    sale_price      REAL    NOT NULL DEFAULT 0,
    quantity        INTEGER NOT NULL DEFAULT 0,
    min_stock       INTEGER NOT NULL DEFAULT 10,
    barcode         TEXT    UNIQUE,
    supplier_id     INTEGER,
    created_at      TEXT    DEFAULT (datetime('now')),
    updated_at      TEXT    DEFAULT (datetime('now')),
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
  );

  CREATE TABLE IF NOT EXISTS customers (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id      TEXT    UNIQUE NOT NULL,
    name             TEXT    NOT NULL,
    phone            TEXT,
    address          TEXT,
    total_purchased  REAL    DEFAULT 0,
    balance_due      REAL    DEFAULT 0,
    created_at       TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS suppliers (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    name             TEXT    NOT NULL,
    phone            TEXT,
    address          TEXT,
    total_purchased  REAL    DEFAULT 0,
    balance_due      REAL    DEFAULT 0,
    created_at       TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sales (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    bill_number     TEXT    UNIQUE NOT NULL,
    customer_id     INTEGER,
    customer_name   TEXT,
    total_amount    REAL    NOT NULL DEFAULT 0,
    discount        REAL    DEFAULT 0,
    net_amount      REAL    NOT NULL DEFAULT 0,
    paid_amount     REAL    DEFAULT 0,
    balance         REAL    DEFAULT 0,
    payment_method  TEXT    DEFAULT 'cash',
    sale_date       TEXT    DEFAULT (datetime('now')),
    notes           TEXT,
    FOREIGN KEY (customer_id) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS sale_items (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id         INTEGER NOT NULL,
    medicine_id     INTEGER NOT NULL,
    medicine_name   TEXT    NOT NULL,
    batch_number    TEXT,
    quantity        INTEGER NOT NULL,
    unit_price      REAL    NOT NULL,
    total_price     REAL    NOT NULL,
    FOREIGN KEY (sale_id)     REFERENCES sales(id),
    FOREIGN KEY (medicine_id) REFERENCES medicines(id)
  );

  CREATE TABLE IF NOT EXISTS purchases (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_number  TEXT    UNIQUE NOT NULL,
    supplier_id      INTEGER NOT NULL,
    total_amount     REAL    NOT NULL DEFAULT 0,
    paid_amount      REAL    DEFAULT 0,
    balance          REAL    DEFAULT 0,
    purchase_date    TEXT    DEFAULT (datetime('now')),
    notes            TEXT,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
  );

  CREATE TABLE IF NOT EXISTS purchase_items (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_id  INTEGER NOT NULL,
    medicine_id  INTEGER NOT NULL,
    medicine_name TEXT   NOT NULL,
    quantity     INTEGER NOT NULL,
    unit_price   REAL    NOT NULL,
    total_price  REAL    NOT NULL,
    FOREIGN KEY (purchase_id) REFERENCES purchases(id),
    FOREIGN KEY (medicine_id) REFERENCES medicines(id)
  );

  CREATE TABLE IF NOT EXISTS customer_payments (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id   INTEGER NOT NULL,
    amount        REAL    NOT NULL,
    payment_date  TEXT    DEFAULT (datetime('now')),
    notes         TEXT,
    FOREIGN KEY (customer_id) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS supplier_payments (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    supplier_id   INTEGER NOT NULL,
    amount        REAL    NOT NULL,
    payment_date  TEXT    DEFAULT (datetime('now')),
    notes         TEXT,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
  );

`);

// ========================
// SAMPLE DATA (Pehli baar)
// ========================
const count = db.prepare('SELECT COUNT(*) as c FROM medicines').get();
if (count.c === 0) {
  db.prepare(`INSERT INTO suppliers (name, phone, address) VALUES (?, ?, ?)`).run('MedLine Wholesale', '0300-1234567', 'Karachi, Saddar');
  db.prepare(`INSERT INTO suppliers (name, phone, address) VALUES (?, ?, ?)`).run('City Pharma', '0321-9876543', 'Lahore, Anarkali');

  const ins = db.prepare(`
    INSERT INTO medicines (name, generic_name, category, batch_number, expiry_date, purchase_price, sale_price, quantity, barcode, supplier_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  ins.run('Panadol 500mg',    'Paracetamol',    'Analgesic',   'BT-001', '2026-06-30', 15,  25,  200, '6281007040001', 1);
  ins.run('Augmentin 625mg',  'Amoxicillin',    'Antibiotic',  'BT-002', '2025-12-31', 180, 260, 50,  '6281007040002', 1);
  ins.run('ORS Sachet',       'Oral Rehydration','Electrolyte','BT-003', '2026-03-31', 8,   15,  300, '6281007040003', 2);
  ins.run('Ventolin Inhaler', 'Salbutamol',     'Respiratory', 'BT-004', '2025-09-30', 350, 480, 20,  '6281007040004', 2);
  ins.run('Metformin 500mg',  'Metformin HCl',  'Diabetes',    'BT-005', '2026-01-31', 45,  75,  150, '6281007040005', 1);
  ins.run('Brufen 400mg',     'Ibuprofen',      'Analgesic',   'BT-006', '2026-08-31', 20,  35,  8,   '6281007040006', 2);

  db.prepare(`INSERT INTO customers (customer_id, name, phone, address) VALUES (?, ?, ?, ?)`).run('CUST-001', 'Ahmed Khan',  '0321-1111111', 'Gulshan-e-Iqbal');
  db.prepare(`INSERT INTO customers (customer_id, name, phone, address) VALUES (?, ?, ?, ?)`).run('CUST-002', 'Fatima Bibi', '0333-2222222', 'North Karachi');
}

console.log(`✅ Database ready: ${DB_PATH}`);
module.exports = db;
