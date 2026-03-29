// models/Sale.js
const db       = require('../config/database');
const Medicine = require('./Medicine');
const Customer = require('./Customer');

function billNumber() {
  const d    = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `BILL-${d}-${rand}`;
}

const Sale = {

  getAll(filters = {}) {
    let q = `SELECT s.*, c.name AS customer_full_name
             FROM sales s
             LEFT JOIN customers c ON s.customer_id = c.id
             WHERE 1=1`;
    const p = [];
    if (filters.date)        { q += ' AND DATE(s.sale_date) = ?';   p.push(filters.date); }
    if (filters.customer_id) { q += ' AND s.customer_id = ?';       p.push(filters.customer_id); }
    if (filters.start_date)  { q += ' AND DATE(s.sale_date) >= ?';  p.push(filters.start_date); }
    if (filters.end_date)    { q += ' AND DATE(s.sale_date) <= ?';  p.push(filters.end_date); }
    q += ' ORDER BY s.sale_date DESC LIMIT 200';
    return db.prepare(q).all(...p);
  },

  getById(id) {
    const sale = db.prepare(`
      SELECT s.*, c.name AS customer_full_name, c.phone AS customer_phone
      FROM sales s
      LEFT JOIN customers c ON s.customer_id = c.id
      WHERE s.id = ?`).get(id);
    if (!sale) return null;
    sale.items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(id);
    return sale;
  },

  // Bill create karo + stock deduct + customer balance update (sab ek transaction mein)
  create(data) {
    const { customer_id, customer_name, items, discount, paid_amount, payment_method, notes } = data;
    const disc   = parseFloat(discount)    || 0;
    const paid   = parseFloat(paid_amount) || 0;
    const bill   = billNumber();

    let total = 0;
    // Pehle validate karo
    for (const item of items) {
      const med = Medicine.getById(item.medicine_id);
      if (!med) throw new Error(`Medicine ID ${item.medicine_id} nahi mili`);
      if (med.quantity < item.quantity) throw new Error(`${med.name} ka stock kam hai. Available: ${med.quantity}`);
      total += item.quantity * item.unit_price;
    }

    const net     = total - disc;
    const balance = net - paid;

    const run = db.transaction(() => {
      const r = db.prepare(`
        INSERT INTO sales
          (bill_number, customer_id, customer_name, total_amount, discount, net_amount, paid_amount, balance, payment_method, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(bill, customer_id || null, customer_name || 'Walk-in Customer', total, disc, net, paid, balance, payment_method || 'cash', notes || null);

      const sale_id = r.lastInsertRowid;

      for (const item of items) {
        const med = Medicine.getById(item.medicine_id);
        db.prepare(`INSERT INTO sale_items (sale_id, medicine_id, medicine_name, batch_number, quantity, unit_price, total_price) VALUES (?,?,?,?,?,?,?)`).run(
          sale_id, item.medicine_id, med.name, med.batch_number,
          item.quantity, item.unit_price, item.quantity * item.unit_price
        );
        // Stock ghatao
        Medicine.adjustStock(item.medicine_id, -item.quantity, db);
      }

      // Customer balance
      if (customer_id) Customer.updateBalance(customer_id, net, balance, db);

      return sale_id;
    });

    const sale_id = run();
    return this.getById(sale_id);
  },

};

module.exports = Sale;
