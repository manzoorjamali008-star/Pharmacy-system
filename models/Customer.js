// models/Customer.js
const db = require('../config/database');

function nextCustomerId() {
  const row = db.prepare('SELECT COUNT(*) AS cnt FROM customers').get();
  return `CUST-${String(row.cnt + 1).padStart(3, '0')}`;
}

const Customer = {

  getAll(search = '') {
    let q = 'SELECT * FROM customers WHERE 1=1';
    const p = [];
    if (search) {
      q += ' AND (name LIKE ? OR phone LIKE ? OR customer_id LIKE ?)';
      p.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    return db.prepare(q + ' ORDER BY name').all(...p);
  },

  getById(id) {
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
    if (!customer) return null;
    customer.sales    = db.prepare('SELECT * FROM sales WHERE customer_id = ? ORDER BY sale_date DESC LIMIT 30').all(id);
    customer.payments = db.prepare('SELECT * FROM customer_payments WHERE customer_id = ? ORDER BY payment_date DESC').all(id);
    return customer;
  },

  create(data) {
    const customer_id = nextCustomerId();
    const r = db.prepare(`INSERT INTO customers (customer_id, name, phone, address) VALUES (?, ?, ?, ?)`).run(customer_id, data.name, data.phone || null, data.address || null);
    return db.prepare('SELECT * FROM customers WHERE id = ?').get(r.lastInsertRowid);
  },

  update(id, data) {
    db.prepare('UPDATE customers SET name=?, phone=?, address=? WHERE id=?').run(data.name, data.phone, data.address, id);
    return db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
  },

  addPayment(id, amount, notes = '') {
    db.prepare('INSERT INTO customer_payments (customer_id, amount, notes) VALUES (?, ?, ?)').run(id, amount, notes);
    db.prepare('UPDATE customers SET balance_due = MAX(0, balance_due - ?) WHERE id = ?').run(amount, id);
  },

  updateBalance(id, netAmount, balance, trx = db) {
    trx.prepare('UPDATE customers SET total_purchased = total_purchased + ?, balance_due = balance_due + ? WHERE id = ?').run(netAmount, balance, id);
  },

};

module.exports = Customer;
