// models/Medicine.js
// Medicine ke liye saare database queries

const db = require('../config/database');

const Medicine = {

  getAll(filters = {}) {
    let q = `SELECT m.*, s.name AS supplier_name
             FROM medicines m
             LEFT JOIN suppliers s ON m.supplier_id = s.id
             WHERE 1=1`;
    const p = [];

    if (filters.search) {
      q += ' AND (m.name LIKE ? OR m.generic_name LIKE ? OR m.barcode LIKE ?)';
      p.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`);
    }
    if (filters.category) {
      q += ' AND m.category = ?';
      p.push(filters.category);
    }
    if (filters.low_stock === 'true') {
      q += ' AND m.quantity <= m.min_stock';
    }
    if (filters.expiring === 'true') {
      q += " AND m.expiry_date <= date('now', '+90 days') AND m.expiry_date >= date('now')";
    }
    q += ' ORDER BY m.name';
    return db.prepare(q).all(...p);
  },

  getById(id) {
    return db.prepare(`SELECT m.*, s.name AS supplier_name
                       FROM medicines m
                       LEFT JOIN suppliers s ON m.supplier_id = s.id
                       WHERE m.id = ?`).get(id);
  },

  getByBarcode(barcode) {
    return db.prepare('SELECT * FROM medicines WHERE barcode = ?').get(barcode);
  },

  create(data) {
    const result = db.prepare(`
      INSERT INTO medicines
        (name, generic_name, category, batch_number, expiry_date,
         purchase_price, sale_price, quantity, min_stock, barcode, supplier_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.name, data.generic_name || null, data.category || null,
      data.batch_number || null, data.expiry_date || null,
      data.purchase_price, data.sale_price,
      data.quantity || 0, data.min_stock || 10,
      data.barcode || null, data.supplier_id || null
    );
    return this.getById(result.lastInsertRowid);
  },

  update(id, data) {
    db.prepare(`
      UPDATE medicines SET
        name=?, generic_name=?, category=?, batch_number=?, expiry_date=?,
        purchase_price=?, sale_price=?, quantity=?, min_stock=?, barcode=?,
        supplier_id=?, updated_at=datetime('now')
      WHERE id=?
    `).run(
      data.name, data.generic_name, data.category,
      data.batch_number, data.expiry_date,
      data.purchase_price, data.sale_price,
      data.quantity, data.min_stock, data.barcode,
      data.supplier_id || null, id
    );
    return this.getById(id);
  },

  delete(id) {
    return db.prepare('DELETE FROM medicines WHERE id = ?').run(id);
  },

  adjustStock(id, qty, trx = db) {
    trx.prepare("UPDATE medicines SET quantity = quantity + ?, updated_at = datetime('now') WHERE id = ?").run(qty, id);
  },

  getCategories() {
    return db.prepare(`SELECT DISTINCT category FROM medicines WHERE category IS NOT NULL ORDER BY category`).all().map(r => r.category);
  },

};

module.exports = Medicine;
