// src/routes/products.js
const express = require("express");
const { poolConnect, pool, sql } = require("../database/db");
const { authenticateToken, requireRole } = require("../middleware/auth");

const router = express.Router();

/**
 * ============================
 * Create new product (Admin only)
 * ============================
 */
router.post("/", authenticateToken, requireRole(["admin"]), async (req, res) => {
  const { name, description, price, quantity } = req.body;

  try {
    await poolConnect;

    await pool.request()
      .input("name", sql.NVarChar(255), name)
      .input("description", sql.NVarChar(sql.MAX), description || null)
      .input("price", sql.Decimal(10, 2), price)
      .input("quantity", sql.Int, quantity)
      .query(`
        INSERT INTO Products (name, description, price, quantity, created_at)
        VALUES (@name, @description, @price, @quantity, GETDATE())
      `);

    res.status(201).json({ message: "Product added successfully" });
  } catch (error) {
    console.error("Error adding product:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

/**
 * ============================
 * Get all products
 * ============================
 */
router.get("/", authenticateToken, async (req, res) => {
  try {
    await poolConnect;

    const result = await pool.request().query(`
      SELECT id, name, description, price, quantity, created_at, updated_at
      FROM Products
    `);

    res.json(result.recordset);
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

/**
 * ============================
 * Update product (Admin only)
 * ============================
 */
router.put("/:id", authenticateToken, requireRole(["admin"]), async (req, res) => {
  const { id } = req.params;
  const { name, description, price, quantity } = req.body;

  try {
    await poolConnect;

    await pool.request()
      .input("id", sql.Int, id)
      .input("name", sql.NVarChar(255), name)
      .input("description", sql.NVarChar(sql.MAX), description || null)
      .input("price", sql.Decimal(10, 2), price)
      .input("quantity", sql.Int, quantity)
      .query(`
        UPDATE Products 
        SET name = @name, 
            description = @description, 
            price = @price, 
            quantity = @quantity, 
            updated_at = GETDATE()
        WHERE id = @id
      `);

    res.json({ message: "Product updated successfully" });
  } catch (error) {
    console.error("Error updating product:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

/**
 * ============================
 * Delete product (Admin only)
 * ============================
 */
router.delete("/:id", authenticateToken, requireRole(["admin"]), async (req, res) => {
  const { id } = req.params;

  try {
    await poolConnect;

    await pool.request()
      .input("id", sql.Int, id)
      .query(`DELETE FROM Products WHERE id = @id`);

    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error deleting product:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

module.exports = router;
