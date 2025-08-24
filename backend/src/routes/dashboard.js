const express = require('express');
const { db } = require('../database/init');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /dashboard/summary - Admin overview
router.get('/summary', authenticateToken, (req, res) => {
  const query = `
    SELECT 
      COUNT(*) AS total_orders,
      SUM(CASE WHEN payment_status = 'completed' THEN total_amount ELSE 0 END) AS total_revenue,
      SUM(CASE 
        WHEN o.payment_status = 'completed' AND pt.payment_method = 'cash' 
        THEN o.total_amount ELSE 0 END) AS total_cash,
      SUM(CASE 
        WHEN o.payment_status = 'completed' AND pt.payment_method = 'mpesa' 
        THEN o.total_amount ELSE 0 END) AS total_mpesa
    FROM orders o
    LEFT JOIN payment_transactions pt ON o.id = pt.order_id
  `;

  db.get(query, [], (err, summary) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json({
      totalOrders: summary.total_orders,
      totalRevenue: summary.total_revenue,
      totalCashPayments: summary.total_cash,
      totalMpesaPayments: summary.total_mpesa
    });
  });
});

module.exports = router;
