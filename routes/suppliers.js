// routes/suppliers.js
const express  = require('express');
const router   = express.Router();
const Supplier = require('../models/Supplier');
const Medicine = require('../models/Medicine');
const db       = require('../config/database');

router.get('/', (req, res, next) => {
  try {
    res.json({ success: true, data: Supplier.getAll() });
  } catch (e) { next(e); }
});

router.get('/:id', (req, res, next) => {
  try {
    const s = Supplier.getById(req.params.id);
    if (!s) return res.status(404).json({ success: false, error: 'Supplier nahi mila' });
    res.json({ success: true, data: s });
  } catch (e) { next(e); }
});

router.post('/', (req, res, next) => {
  try {
    if (!req.body.name) return res.status(400).json({ success: false, error: 'Naam zaroori hai' });
    const s = Supplier.create(req.body);
    res.status(201).json({ success: true, data: s });
  } catch (e) { next(e); }
});

router.put('/:id', (req, res, next) => {
  try {
    res.json({ success: true, data: Supplier.update(req.params.id, req.body) });
  } catch (e) { next(e); }
});

// Purchase record karo + stock update
router.post('/:id/purchase', (req, res, next) => {
  try {
    const { items, paid_amount, notes } = req.body;
    if (!items || !items.length) return res.status(400).json({ success: false, error: 'Koi item nahi' });

    const supplier_id = req.params.id;
    const d    = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const po   = `PO-${d}-${Math.floor(Math.random() * 9000) + 1000}`;
    let   total = 0;
    for (const i of items) total += i.quantity * i.unit_price;
    const paid    = parseFloat(paid_amount) || 0;
    const balance = total - paid;

    const run = db.transaction(() => {
      const r = db.prepare(`INSERT INTO purchases (purchase_number, supplier_id, total_amount, paid_amount, balance, notes) VALUES (?,?,?,?,?,?)`).run(po, supplier_id, total, paid, balance, notes || null);
      const purchase_id = r.lastInsertRowid;

      for (const item of items) {
        const med = Medicine.getById(item.medicine_id);
        db.prepare(`INSERT INTO purchase_items (purchase_id, medicine_id, medicine_name, quantity, unit_price, total_price) VALUES (?,?,?,?,?,?)`).run(purchase_id, item.medicine_id, med.name, item.quantity, item.unit_price, item.quantity * item.unit_price);
        Medicine.adjustStock(item.medicine_id, +item.quantity, db);
        // Purchase price update karo
        db.prepare(`UPDATE medicines SET purchase_price=?, updated_at=datetime('now') WHERE id=?`).run(item.unit_price, item.medicine_id);
      }

      db.prepare('UPDATE suppliers SET total_purchased=total_purchased+?, balance_due=balance_due+? WHERE id=?').run(total, balance, supplier_id);
      return { purchase_number: po, purchase_id };
    });

    const result = run();
    res.status(201).json({ success: true, message: 'Purchase record ho gaya', ...result });
  } catch (e) { next(e); }
});

// Supplier ko payment karo
router.post('/:id/payment', (req, res, next) => {
  try {
    const { amount, notes } = req.body;
    if (!amount || amount <= 0) return res.status(400).json({ success: false, error: 'Amount sahi nahi' });
    Supplier.addPayment(req.params.id, parseFloat(amount), notes);
    res.json({ success: true, message: `Rs.${amount} payment record ho gayi` });
  } catch (e) { next(e); }
});

module.exports = router;
