// routes/payments.js
const express = require('express');
const { poolConnect, pool, sql } = require('../database/db'); // ✅ Use your MSSQL setup
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Simulate MPESA STK Push
router.post('/mpesa/stkpush', authenticateToken, async (req, res) => {
  const { orderId, phoneNumber, amount } = req.body;

  if (!orderId || !phoneNumber || !amount) {
    return res.status(400).json({ error: 'Order ID, phone number, and amount are required' });
  }

  const transactionId = `MPESA-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

  try {
    await poolConnect;

    await pool.request()
      .input('orderId', sql.Int, orderId)
      .input('transactionId', sql.VarChar, transactionId)
      .input('amount', sql.Decimal(10, 2), amount)
      .input('phoneNumber', sql.VarChar, phoneNumber)
      .query(`
        INSERT INTO payment_transactions (order_id, transaction_id, payment_method, amount, phone_number, status)
        VALUES (@orderId, @transactionId, 'mpesa', @amount, @phoneNumber, 'pending')
      `);

    // Simulate async payment confirmation
    setTimeout(async () => {
      const receiptNumber = `M${Date.now().toString().slice(-8)}`;

      try {
        await pool.request()
          .input('receiptNumber', sql.VarChar, receiptNumber)
          .input('transactionId', sql.VarChar, transactionId)
          .query(`
            UPDATE payment_transactions
            SET status = 'completed', mpesa_receipt_number = @receiptNumber
            WHERE transaction_id = @transactionId
          `);

        await pool.request()
          .input('receiptNumber', sql.VarChar, receiptNumber)
          .input('orderId', sql.Int, orderId)
          .query(`
            UPDATE orders
            SET payment_status = 'completed', mpesa_transaction_id = @receiptNumber
            WHERE id = @orderId
          `);
      } catch (err) {
        console.error('Async MPESA confirmation failed:', err);
      }

    }, 5000);

    res.json({
      message: 'STK push initiated successfully',
      transactionId,
      checkoutRequestId: `ws_CO_${Date.now()}`
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error', details: err.message });
  }
});

// Cash Payment
router.post('/cash', authenticateToken, async (req, res) => {
  const { orderId, amount } = req.body;

  if (!orderId || !amount) {
    return res.status(400).json({ error: 'Order ID and amount are required' });
  }

  const transactionId = `CASH-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

  try {
    await poolConnect;

    const transaction = await pool.transaction();
    await transaction.begin();

    const request = transaction.request();

    await request
      .input('orderId', sql.Int, orderId)
      .input('transactionId', sql.VarChar, transactionId)
      .input('amount', sql.Decimal(10, 2), amount)
      .query(`
        INSERT INTO payment_transactions (order_id, transaction_id, payment_method, amount, status)
        VALUES (@orderId, @transactionId, 'cash', @amount, 'completed')
      `);

    await request
      .input('orderId', sql.Int, orderId)
      .query(`
        UPDATE orders
        SET payment_status = 'completed'
        WHERE id = @orderId
      `);

    await transaction.commit();

    res.json({
      message: 'Cash payment processed successfully',
      transactionId
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error', details: err.message });
  }
});

// Payment status
router.get('/status/:transactionId', authenticateToken, async (req, res) => {
  const { transactionId } = req.params;

  try {
    await poolConnect;

    const result = await pool.request()
      .input('transactionId', sql.VarChar, transactionId)
      .query(`
        SELECT * FROM payment_transactions WHERE transaction_id = @transactionId
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    res.json(result.recordset[0]);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error', details: err.message });
  }
});

module.exports = router;
