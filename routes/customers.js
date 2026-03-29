// routes/customers.js
const express  = require('express');
const router   = express.Router();
const Customer = require('../models/Customer');
const { validateCustomer } = require('../middleware/validate');

router.get('/', (req, res, next) => {
  try {
    res.json({ success: true, data: Customer.getAll(req.query.search) });
  } catch (e) { next(e); }
});

router.get('/:id', (req, res, next) => {
  try {
    const c = Customer.getById(req.params.id);
    if (!c) return res.status(404).json({ success: false, error: 'Customer nahi mila' });
    res.json({ success: true, data: c });
  } catch (e) { next(e); }
});

router.post('/', validateCustomer, (req, res, next) => {
  try {
    const c = Customer.create(req.body);
    res.status(201).json({ success: true, data: c, message: 'Customer add ho gaya' });
  } catch (e) { next(e); }
});

router.put('/:id', validateCustomer, (req, res, next) => {
  try {
    const c = Customer.update(req.params.id, req.body);
    res.json({ success: true, data: c, message: 'Customer update ho gaya' });
  } catch (e) { next(e); }
});

// Payment receive karo customer se
router.post('/:id/payment', (req, res, next) => {
  try {
    const { amount, notes } = req.body;
    if (!amount || isNaN(amount) || amount <= 0)
      return res.status(400).json({ success: false, error: 'Amount sahi nahi hai' });
    Customer.addPayment(req.params.id, parseFloat(amount), notes);
    res.json({ success: true, message: `Rs.${amount} payment record ho gayi` });
  } catch (e) { next(e); }
});

module.exports = router;
