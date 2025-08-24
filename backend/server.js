const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

// Database initialization
const { initializeDatabase } = require('./src/database/init');

// Route imports
const authRoutes = require('./src/routes/auth');
const userRoutes = require('./src/routes/users');
const productRoutes = require('./src/routes/products');
const orderRoutes = require('./src/routes/orders');
const paymentRoutes = require('./src/routes/payments');
const reportRoutes = require('./src/routes/reports');
const dashboardRoutes = require('./src/routes/dashboard');

const app = express();

// Debug: Check what is being imported
console.log('authRoutes:', typeof authRoutes);
console.log('userRoutes:', typeof userRoutes);
console.log('productRoutes:', typeof productRoutes);
console.log('orderRoutes:', typeof orderRoutes);
console.log('paymentRoutes:', typeof paymentRoutes);
console.log('reportRoutes:', typeof reportRoutes);
console.log('dashboardRoutes:', typeof dashboardRoutes);

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// API Routes
app.use('/api/auth', authRoutes);             // Login
app.use('/api/users', userRoutes);            // Admin: manage users
app.use('/api/products', productRoutes);      // Admin: manage products
app.use('/api/orders', orderRoutes);          // Cashier: handle orders
app.use('/api/payments', paymentRoutes);      // Cashier: handle payments
app.use('/api/reports', reportRoutes);        // Admin: download reports
app.use('/api/dashboard', dashboardRoutes);   // Admin: dashboard stats

// 404 Not Found
app.use((req, res, next) => {
  res.status(404).json({ message: 'Endpoint not found' });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err.stack);
  res.status(500).json({ 
    message: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Initialize database and start server
const PORT = process.env.PORT || 5000;

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✅ Server running at: http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });