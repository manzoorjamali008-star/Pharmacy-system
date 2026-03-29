// middleware/validate.js
// Request validation helpers

const validateMedicine = (req, res, next) => {
  const { name, purchase_price, sale_price } = req.body;

  if (!name || name.trim() === '') {
    return res.status(400).json({ success: false, error: 'Medicine ka naam zaroori hai' });
  }
  if (purchase_price === undefined || isNaN(purchase_price) || purchase_price < 0) {
    return res.status(400).json({ success: false, error: 'Purchase price sahi nahi hai' });
  }
  if (sale_price === undefined || isNaN(sale_price) || sale_price < 0) {
    return res.status(400).json({ success: false, error: 'Sale price sahi nahi hai' });
  }

  next();
};

const validateCustomer = (req, res, next) => {
  const { name } = req.body;
  if (!name || name.trim() === '') {
    return res.status(400).json({ success: false, error: 'Customer ka naam zaroori hai' });
  }
  next();
};

const validateSale = (req, res, next) => {
  const { items } = req.body;
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, error: 'Bill mein kam az kam ek item honi chahiye' });
  }
  next();
};

module.exports = { validateMedicine, validateCustomer, validateSale };
