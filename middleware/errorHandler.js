// middleware/errorHandler.js
// Global error handling middleware

const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${new Date().toISOString()} - ${err.message}`);
  console.error(err.stack);

  // SQLite unique constraint
  if (err.message && err.message.includes('UNIQUE constraint failed')) {
    return res.status(409).json({
      success: false,
      error: 'Yeh record pehle se exist karta hai (duplicate entry)',
    });
  }

  // SQLite foreign key
  if (err.message && err.message.includes('FOREIGN KEY constraint failed')) {
    return res.status(400).json({
      success: false,
      error: 'Related record nahi mila (invalid reference)',
    });
  }

  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Server mein koi masla hua',
  });
};

// 404 handler
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    error: `Route nahi mili: ${req.method} ${req.originalUrl}`,
  });
};

module.exports = { errorHandler, notFound };
