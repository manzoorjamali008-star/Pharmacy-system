// models/Supplier.js
const db = require('../config/database');

const Supplier = {

  getAll() {
    return db.prepare('SELECT * FROM suppliers ORDER BY name').all();
  },

  getById(id) {
    const s = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id);
    if (!s) return null;
    s.purchases = db.prepare('SELECT * FROM purchases WHERE supplier_id = ? ORDER BY purchase_date DESC').all(id);
    s.payments  = db.prepare('SELECT * FROM supplier_payments WHERE supplier_id = ? ORDER BY payment_date DESC').all(id);
    return s;
  },

  create(data) {
    const r = db.prepare('INSERT INTO suppliers (name, phone, address) VALUES (?, ?, ?)').run(data.name, data.phone || null, data.address || null);
    return db.prepare('SELECT * FROM suppliers WHERE id = ?').get(r.lastInsertRowid);
  },

  update(id, data) {
    db.prepare('UPDATE suppliers SET name=?, phone=?, address=? WHERE id=?').run(data.name, data.phone, data.address, id);
    return db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id);
  },

  addPayment(id, amount, notes = '') {
    db.prepare('INSERT INTO supplier_payments (supplier_id, amount, notes) VALUES (?, ?, ?)').run(id, amount, notes);
    db.prepare('UPDATE suppliers SET balance_due = MAX(0, balance_due - ?) WHERE id = ?').run(amount, id);
  },

};

module.exports = Supplier;
