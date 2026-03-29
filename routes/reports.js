// routes/reports.js
const express = require('express');
const router  = express.Router();
const db      = require('../config/database');

// Dashboard
router.get('/dashboard', (req, res, next) => {
  try {
    const today      = new Date().toISOString().slice(0, 10);
    const monthStart = today.slice(0, 7) + '-01';

    const todaySale   = db.prepare(`SELECT COALESCE(SUM(net_amount),0) AS total, COUNT(*) AS count FROM sales WHERE DATE(sale_date)=?`).get(today);
    const monthSale   = db.prepare(`SELECT COALESCE(SUM(net_amount),0) AS total FROM sales WHERE DATE(sale_date)>=?`).get(monthStart);
    const medicines   = db.prepare(`SELECT COUNT(*) AS count FROM medicines`).get();
    const lowStock    = db.prepare(`SELECT COUNT(*) AS count FROM medicines WHERE quantity<=min_stock`).get();
    const expiring    = db.prepare(`SELECT COUNT(*) AS count FROM medicines WHERE expiry_date<=date('now','+90 days') AND expiry_date>=date('now')`).get();
    const customers   = db.prepare(`SELECT COUNT(*) AS count FROM customers`).get();
    const custBalance = db.prepare(`SELECT COALESCE(SUM(balance_due),0) AS total FROM customers`).get();
    const supBalance  = db.prepare(`SELECT COALESCE(SUM(balance_due),0) AS total FROM suppliers`).get();
    const weekSales   = db.prepare(`SELECT DATE(sale_date) AS date, SUM(net_amount) AS total, COUNT(*) AS count FROM sales WHERE DATE(sale_date)>=date('now','-6 days') GROUP BY DATE(sale_date) ORDER BY date`).all();

    res.json({ success: true, data: {
      today_sale: todaySale, month_sale: monthSale,
      total_medicines: medicines.count, low_stock: lowStock.count,
      expiring_soon: expiring.count, total_customers: customers.count,
      pending_balance: custBalance.total, supplier_balance: supBalance.total,
      week_sales: weekSales,
    }});
  } catch (e) { next(e); }
});

// Daily report
router.get('/daily', (req, res, next) => {
  try {
    const date  = req.query.date || new Date().toISOString().slice(0, 10);
    const sales = db.prepare(`SELECT s.*, c.name AS customer_full_name FROM sales s LEFT JOIN customers c ON s.customer_id=c.id WHERE DATE(s.sale_date)=? ORDER BY s.sale_date DESC`).all(date);
    const sum   = db.prepare(`SELECT COALESCE(SUM(total_amount),0) AS gross, COALESCE(SUM(discount),0) AS discount, COALESCE(SUM(net_amount),0) AS net, COALESCE(SUM(paid_amount),0) AS collected, COALESCE(SUM(balance),0) AS pending, COUNT(*) AS bills FROM sales WHERE DATE(sale_date)=?`).get(date);
    res.json({ success: true, data: { date, sales, summary: sum }});
  } catch (e) { next(e); }
});

// Monthly report
router.get('/monthly', (req, res, next) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const [y, m] = month.split('-');
    const start  = `${month}-01`;
    const end    = new Date(+y, +m, 0).toISOString().slice(0, 10);

    const summary = db.prepare(`SELECT COALESCE(SUM(net_amount),0) AS revenue, COALESCE(SUM(discount),0) AS discount, COUNT(*) AS bills FROM sales WHERE DATE(sale_date) BETWEEN ? AND ?`).get(start, end);
    const profit  = db.prepare(`SELECT COALESCE(SUM(si.total_price-(m.purchase_price*si.quantity)),0) AS profit FROM sale_items si JOIN sales s ON si.sale_id=s.id JOIN medicines m ON si.medicine_id=m.id WHERE DATE(s.sale_date) BETWEEN ? AND ?`).get(start, end);
    const daily   = db.prepare(`SELECT DATE(sale_date) AS date, SUM(net_amount) AS revenue, COUNT(*) AS bills FROM sales WHERE DATE(sale_date) BETWEEN ? AND ? GROUP BY DATE(sale_date) ORDER BY date`).all(start, end);
    const top     = db.prepare(`SELECT si.medicine_name, SUM(si.quantity) AS qty_sold, SUM(si.total_price) AS revenue FROM sale_items si JOIN sales s ON si.sale_id=s.id WHERE DATE(s.sale_date) BETWEEN ? AND ? GROUP BY si.medicine_name ORDER BY qty_sold DESC LIMIT 10`).all(start, end);

    res.json({ success: true, data: { month, summary, profit: profit.profit, daily_breakdown: daily, top_medicines: top }});
  } catch (e) { next(e); }
});

// Stock report
router.get('/stock', (req, res, next) => {
  try {
    const all      = db.prepare(`SELECT m.*, s.name AS supplier_name FROM medicines m LEFT JOIN suppliers s ON m.supplier_id=s.id ORDER BY m.name`).all();
    const lowStock = all.filter(m => m.quantity <= m.min_stock);
    const outOf    = all.filter(m => m.quantity === 0);
    const purchVal = all.reduce((s, m) => s + m.purchase_price * m.quantity, 0);
    const saleVal  = all.reduce((s, m) => s + m.sale_price  * m.quantity, 0);
    res.json({ success: true, data: { medicines: all, low_stock: lowStock, out_of_stock: outOf, total_purchase_value: purchVal, total_sale_value: saleVal }});
  } catch (e) { next(e); }
});

// Expired medicines
router.get('/expired', (req, res, next) => {
  try {
    const expired = db.prepare(`SELECT * FROM medicines WHERE expiry_date < date('now') ORDER BY expiry_date`).all();
    const soon    = db.prepare(`SELECT * FROM medicines WHERE expiry_date >= date('now') AND expiry_date <= date('now','+90 days') ORDER BY expiry_date`).all();
    res.json({ success: true, data: { expired, expiring_soon: soon }});
  } catch (e) { next(e); }
});

module.exports = router;
