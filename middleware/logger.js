// middleware/logger.js
// Simple request logger - logs to console + logs/app.log file

const fs   = require('fs');
const path = require('path');

const logFile = path.join(__dirname, '..', 'logs', 'app.log');

const logger = (req, res, next) => {
  const start = Date.now();
  const timestamp = new Date().toISOString();

  res.on('finish', () => {
    const ms   = Date.now() - start;
    const line = `[${timestamp}] ${req.method} ${req.originalUrl} → ${res.statusCode} (${ms}ms)\n`;

    // Console mein dikhao
    const color = res.statusCode >= 400 ? '\x1b[31m' : '\x1b[32m';
    process.stdout.write(`${color}${line}\x1b[0m`);

    // File mein likho (silently ignore errors)
    fs.appendFile(logFile, line, () => {});
  });

  next();
};

module.exports = logger;
