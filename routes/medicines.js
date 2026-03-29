// routes/medicines.js
const express  = require('express');
const router   = express.Router();
const Medicine = require('../models/Medicine');
const { validateMedicine } = require('../middleware/validate');

// GET /api/medicines
router.get('/', (req, res, next) => {
  try {
    const data = Medicine.getAll(req.query);
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

// GET /api/medicines/categories
router.get('/categories', (req, res, next) => {
  try {
    res.json({ success: true, data: Medicine.getCategories() });
  } catch (e) { next(e); }
});

// GET /api/medicines/barcode/:code
router.get('/barcode/:code', (req, res, next) => {
  try {
    const med = Medicine.getByBarcode(req.params.code);
    if (!med) return res.status(404).json({ success: false, error: 'Medicine barcode se nahi mili' });
    res.json({ success: true, data: med });
  } catch (e) { next(e); }
});

// GET /api/medicines/:id
router.get('/:id', (req, res, next) => {
  try {
    const med = Medicine.getById(req.params.id);
    if (!med) return res.status(404).json({ success: false, error: 'Medicine nahi mili' });
    res.json({ success: true, data: med });
  } catch (e) { next(e); }
});

// POST /api/medicines
router.post('/', validateMedicine, (req, res, next) => {
  try {
    const med = Medicine.create(req.body);
    res.status(201).json({ success: true, data: med, message: 'Medicine add ho gayi' });
  } catch (e) { next(e); }
});

// PUT /api/medicines/:id
router.put('/:id', validateMedicine, (req, res, next) => {
  try {
    const existing = Medicine.getById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Medicine nahi mili' });
    const med = Medicine.update(req.params.id, req.body);
    res.json({ success: true, data: med, message: 'Medicine update ho gayi' });
  } catch (e) { next(e); }
});

// DELETE /api/medicines/:id
router.delete('/:id', (req, res, next) => {
  try {
    Medicine.delete(req.params.id);
    res.json({ success: true, message: 'Medicine delete ho gayi' });
  } catch (e) { next(e); }
});

module.exports = router;
