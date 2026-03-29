// routes/sales.js
const express = require('express');
const router  = express.Router();
const Sale    = require('../models/Sale');
const { generateReceipt } = require('../views/receipt');
const { validateSale }    = require('../middleware/validate');

// GET /api/sales
router.get('/', (req, res, next) => {
  try {
    res.json({ success: true, data: Sale.getAll(req.query) });
  } catch (e) { next(e); }
});

// GET /api/sales/:id
router.get('/:id', (req, res, next) => {
  try {
    const sale = Sale.getById(req.params.id);
    if (!sale) return res.status(404).json({ success: false, error: 'Sale nahi mili' });
    res.json({ success: true, data: sale });
  } catch (e) { next(e); }
});

// POST /api/sales  — naya bill banao
router.post('/', validateSale, (req, res, next) => {
  try {
    const sale = Sale.create(req.body);
    res.status(201).json({ success: true, data: sale, message: `Bill ${sale.bill_number} ban gaya` });
  } catch (e) { next(e); }
});

// GET /api/sales/:id/pdf  — receipt print
router.get('/:id/pdf', (req, res, next) => {
  try {
    const sale = Sale.getById(req.params.id);
    if (!sale) return res.status(404).json({ success: false, error: 'Sale nahi mili' });
    generateReceipt(sale, res);
  } catch (e) { next(e); }
});

module.exports = router;
