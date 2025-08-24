const express = require('express');
const ExcelJS = require('exceljs');
const { poolPromise, sql } = require('../database/db');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

/**
 * ============================
 * SALES REPORT
 * ============================
 */
router.get('/sales', authenticateToken, requireRole(['admin']), async (req, res) => {
  const { startDate, endDate, format } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'Start date and end date are required' });
  }

  try {
    const pool = await poolPromise;

    // Sales data
    const salesResult = await pool.request()
      .input('startDate', sql.DateTime, startDate)
      .input('endDate', sql.DateTime, endDate)
      .query(`
        SELECT 
          o.id,
          o.order_number,
          o.created_at,
          o.total_amount,
          o.payment_method,
          o.payment_status,
          o.customer_name,
          o.customer_phone,
          u.first_name + ' ' + u.last_name AS cashier_name,
          STRING_AGG(p.name + ' (x' + CAST(oi.quantity AS VARCHAR) + ')', ', ') AS items
        FROM orders o
        JOIN users u ON o.cashier_id = u.id
        JOIN order_items oi ON o.id = oi.order_id
        JOIN products p ON oi.product_id = p.id
        WHERE o.created_at BETWEEN @startDate AND @endDate
        GROUP BY o.id, o.order_number, o.created_at, o.total_amount, o.payment_method,
                 o.payment_status, o.customer_name, o.customer_phone, u.first_name, u.last_name
        ORDER BY o.created_at DESC
      `);

    const sales = salesResult.recordset;

    if (format === 'excel') {
      // Excel generation
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Sales Report');

      worksheet.addRow(['Restaurant POS Sales Report']);
      worksheet.addRow([`Period: ${startDate} to ${endDate}`]);
      worksheet.addRow([`Generated on: ${new Date().toLocaleString()}`]);
      worksheet.addRow([]);

      worksheet.addRow(['SUMMARY']);
      const totalOrders = sales.length;
      const totalSales = sales.reduce((sum, sale) => sum + parseFloat(sale.total_amount), 0);
      const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;
      worksheet.addRow(['Total Orders:', totalOrders]);
      worksheet.addRow(['Total Sales:', `$${totalSales.toFixed(2)}`]);
      worksheet.addRow(['Average Order Value:', `$${avgOrderValue.toFixed(2)}`]);

      const paymentSummary = {};
      sales.forEach(sale => {
        const method = sale.payment_method.toUpperCase();
        if (!paymentSummary[method]) paymentSummary[method] = { count: 0, total: 0 };
        paymentSummary[method].count++;
        paymentSummary[method].total += parseFloat(sale.total_amount);
      });

      worksheet.addRow([]);
      worksheet.addRow(['Payment Method Breakdown:']);
      Object.entries(paymentSummary).forEach(([method, data]) => {
        worksheet.addRow([`${method}:`, `${data.count} orders`, `$${data.total.toFixed(2)}`]);
      });

      worksheet.addRow([]);
      worksheet.addRow([]);
      worksheet.addRow(['DETAILED SALES']);
      worksheet.addRow([
        'Order Number', 'Date & Time', 'Cashier', 'Customer Name', 'Customer Phone',
        'Items', 'Total Amount', 'Payment Method', 'Payment Status'
      ]).font = { bold: true };

      sales.forEach(sale => {
        worksheet.addRow([
          sale.order_number,
          new Date(sale.created_at).toLocaleString(),
          sale.cashier_name,
          sale.customer_name || 'N/A',
          sale.customer_phone || 'N/A',
          sale.items,
          `$${parseFloat(sale.total_amount).toFixed(2)}`,
          sale.payment_method.toUpperCase(),
          sale.payment_status.toUpperCase()
        ]);
      });

      worksheet.columns.forEach(col => col.width = 15);

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=sales-report-${startDate}-to-${endDate}.xlsx`);
      await workbook.xlsx.write(res);
      res.end();
    } else {
      const totalOrders = sales.length;
      const totalSales = sales.reduce((sum, sale) => sum + parseFloat(sale.total_amount), 0);
      const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;

      const paymentSummary = {};
      sales.forEach(sale => {
        const method = sale.payment_method.toUpperCase();
        if (!paymentSummary[method]) paymentSummary[method] = { count: 0, total: 0 };
        paymentSummary[method].count++;
        paymentSummary[method].total += parseFloat(sale.total_amount);
      });

      res.json({
        summary: {
          totalOrders,
          totalSales: totalSales.toFixed(2),
          avgOrderValue: avgOrderValue.toFixed(2),
          paymentBreakdown: paymentSummary
        },
        sales
      });
    }
  } catch (error) {
    console.error('Report generation error:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

/**
 * ============================
 * DASHBOARD REPORT
 * ============================
 */
router.get('/dashboard', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const pool = await poolPromise;

    // Total orders and sales
    const ordersResult = await pool.request()
      .query(`SELECT COUNT(*) AS totalOrders, ISNULL(SUM(total_amount),0) AS totalSales FROM orders`);
    const { totalOrders, totalSales } = ordersResult.recordset[0];

    // Total products
    const productsResult = await pool.request()
      .query(`SELECT COUNT(*) AS totalProducts FROM products`);
    const { totalProducts } = productsResult.recordset[0];

    // Total users
    const usersResult = await pool.request()
      .query(`SELECT COUNT(*) AS totalUsers FROM users`);
    const { totalUsers } = usersResult.recordset[0];

    // Recent 5 orders
    const recentOrders = await pool.request()
      .query(`
        SELECT TOP 5 
          o.order_number, 
          o.total_amount, 
          o.created_at,
          u.first_name + ' ' + u.last_name AS cashier_name
        FROM orders o
        JOIN users u ON o.cashier_id = u.id
        ORDER BY o.created_at DESC
      `);

    res.json({
      totalOrders,
      totalSales,
      totalProducts,
      totalUsers,
      recentOrders: recentOrders.recordset
    });

  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
});

// Export router
module.exports = router;
