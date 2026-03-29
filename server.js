// server.js  —  Al-Shifa Pharmacy Management System
// Entry point: middleware register karo, routes mount karo, server start karo

const express = require('express');
const cors    = require('cors');
const path    = require('path');

const { PORT, PHARMACY_NAME } = require('./config/app');
const logger  = require('./middleware/logger');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// ── Database initialize karo (tables + sample data)
require('./config/database');

const app = express();

// ══════════════════════════════════════
// MIDDLEWARE
// ══════════════════════════════════════

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(logger);

// Static files — public folder se serve hote hain
// CSS:    /css/style.css
// JS:     /js/api.js, /js/ui.js, /js/app.js
// Images: /images/*
app.use(express.static(path.join(__dirname, 'public')));

// ══════════════════════════════════════
// API ROUTES
// ══════════════════════════════════════

app.use('/api/medicines', require('./routes/medicines'));
app.use('/api/sales',     require('./routes/sales'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/suppliers', require('./routes/suppliers'));
app.use('/api/reports',   require('./routes/reports'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: `${PHARMACY_NAME} — Server chal raha hai ✅`,
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
  });
});

// ── Serve frontend for all non-API routes (SPA support)
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  }
});

// ══════════════════════════════════════
// ERROR HANDLERS  (must be last)
// ══════════════════════════════════════

app.use(notFound);
app.use(errorHandler);

// ══════════════════════════════════════
// START SERVER
// ══════════════════════════════════════

app.listen(PORT, () => {
  console.log('\n' + '═'.repeat(50));
  console.log(`  🏥  ${PHARMACY_NAME}`);
  console.log(`  ✅  Server running at http://localhost:${PORT}`);
  console.log(`  📁  Static files: ./public/`);
  console.log(`  🗄️   Database: ./pharmacy.db`);
  console.log(`  🔗  API base: http://localhost:${PORT}/api`);
  console.log('═'.repeat(50) + '\n');
});
