const express = require('express');
const sql = require('mssql');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Create a new order
router.post('/', authenticateToken, async (req, res) => {
  const { items, customerName, customerPhone, paymentMethod } = req.body;
  const cashierId = req.user.id;

  if (!items || items.length === 0) {
    return res.status(400).json({ error: 'Order items are required' });
  }

  if (!['cash', 'mpesa'].includes(paymentMethod)) {
    return res.status(400).json({ error: 'Invalid payment method' });
  }

  const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
  let totalAmount = 0;
  items.forEach(item => {
    totalAmount += item.quantity * item.unitPrice;
  });

  const transaction = new sql.Transaction();

  try {
    await transaction.begin();

    const request = new sql.Request(transaction);
    const orderResult = await request
      .input('order_number', sql.VarChar, orderNumber)
      .input('cashier_id', sql.Int, cashierId)
      .input('customer_name', sql.VarChar, customerName)
      .input('customer_phone', sql.VarChar, customerPhone)
      .input('total_amount', sql.Decimal(18, 2), totalAmount)
      .input('payment_method', sql.VarChar, paymentMethod)
      .query(`
        INSERT INTO orders (order_number, cashier_id, customer_name, customer_phone, total_amount, payment_method)
        OUTPUT INSERTED.id
        VALUES (@order_number, @cashier_id, @customer_name, @customer_phone, @total_amount, @payment_method)
      `);

    const orderId = orderResult.recordset[0].id;

    for (const item of items) {
      const totalPrice = item.quantity * item.unitPrice;

      await new sql.Request(transaction)
        .input('order_id', sql.Int, orderId)
        .input('product_id', sql.Int, item.productId)
        .input('quantity', sql.Int, item.quantity)
        .input('unit_price', sql.Decimal(18, 2), item.unitPrice)
        .input('total_price', sql.Decimal(18, 2), totalPrice)
        .query(`
          INSERT INTO order_items (order_id, product_id, quantity, unit_price, total_price)
          VALUES (@order_id, @product_id, @quantity, @unit_price, @total_price)
        `);
    }

    await transaction.commit();

    res.status(201).json({
      message: 'Order created successfully',
      orderId,
      orderNumber,
      totalAmount
    });
  } catch (err) {
    console.error('Order error:', err);
    await transaction.rollback();
    res.status(500).json({ error: 'Error creating order' });
  }
});

// Get orders (optionally filtered)
router.get('/', authenticateToken, async (req, res) => {
  const { startDate, endDate, status } = req.query;

  let query = `
    SELECT o.*, u.first_name, u.last_name 
    FROM orders o 
    JOIN users u ON o.cashier_id = u.id
  `;
  const conditions = [];
  const params = [];

  if (startDate && endDate) {
    conditions.push('CAST(o.created_at AS DATE) BETWEEN @startDate AND @endDate');
    params.push({ name: 'startDate', type: sql.Date, value: startDate });
    params.push({ name: 'endDate', type: sql.Date, value: endDate });
  }

  if (status) {
    conditions.push('o.status = @status');
    params.push({ name: 'status', type: sql.VarChar, value: status });
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY o.created_at DESC';

  try {
    const request = new sql.Request();
    params.forEach(p => request.input(p.name, p.type, p.value));
    const result = await request.query(query);
    res.json(result.recordset);
  } catch (err) {
    console.error('Fetch orders error:', err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Get single order and its items
router.get('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    const orderRequest = new sql.Request();
    orderRequest.input('id', sql.Int, id);
    const orderResult = await orderRequest.query(`
      SELECT o.*, u.first_name, u.last_name
      FROM orders o
      JOIN users u ON o.cashier_id = u.id
      WHERE o.id = @id
    `);

    if (orderResult.recordset.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const itemResult = await new sql.Request()
      .input('order_id', sql.Int, id)
      .query(`
        SELECT oi.*, p.name AS product_name
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = @order_id
      `);

    res.json({ ...orderResult.recordset[0], items: itemResult.recordset });
  } catch (err) {
    console.error('Fetch single order error:', err);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

module.exports = router;

