// src/routes/users.js
const express = require("express");
const bcrypt = require("bcryptjs");
const { poolConnect, pool, sql } = require("../database/db");
const { authenticateToken, requireRole } = require("../middleware/auth");

const router = express.Router();

/**
 * ============================
 * Create new user (Admin only)
 * ============================
 */
router.post("/", authenticateToken, requireRole(["admin"]), async (req, res) => {
  const { username, password, role, email, first_name, last_name } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }

  try {
    await poolConnect;
    console.log("Connected to DB - Creating user");

    const existingUser = await pool.request()
      .input("username", sql.NVarChar(100), username)
      .query(`SELECT id FROM Users WHERE username = @username`);

    if (existingUser.recordset.length > 0) {
      return res.status(400).json({ message: "Username already exists" });
    }

    if (email) {
      const existingEmail = await pool.request()
        .input("email", sql.NVarChar(255), email)
        .query(`SELECT id FROM Users WHERE email = @email`);

      if (existingEmail.recordset.length > 0) {
        return res.status(400).json({ message: "Email already in use" });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.request()
      .input("username", sql.NVarChar(100), username)
      .input("password", sql.NVarChar(255), hashedPassword)
      .input("role", sql.NVarChar(50), role || "cashier")
      .input("email", sql.NVarChar(255), email || null)
      .input("first_name", sql.NVarChar(100), first_name || null)
      .input("last_name", sql.NVarChar(100), last_name || null)
      .input("status", sql.NVarChar(20), "active")
      .query(`
        INSERT INTO Users (username, password, role, email, first_name, last_name, status, created_at) 
        OUTPUT inserted.id, inserted.username, inserted.role, inserted.email, inserted.first_name, inserted.last_name, inserted.status, inserted.created_at
        VALUES (@username, @password, @role, @email, @first_name, @last_name, @status, GETDATE())
      `);

    res.status(201).json({
      message: "User created successfully",
      user: result.recordset[0]
    });
  } catch (error) {
    console.error("Error creating user:", error);
    console.error("SQL error:", error); // Detailed SQL error logging
    res.status(500).json({ message: "Internal server error" });
  }
});

/**
 * ============================
 * Get all users (Admin only)
 * ============================
 */
router.get("/", authenticateToken, requireRole(["admin"]), async (req, res) => {
  try {
    await poolConnect;
    console.log("Connected to DB - Fetching users");

    const result = await pool.request().query(`
      SELECT id, username, email, role, first_name, last_name, status, created_at, updated_at 
      FROM Users
    `);

    res.json(result.recordset);
  } catch (error) {
    console.error("Error fetching users:", error);
    console.error("SQL error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

/**
 * ============================
 * Update user status (Admin only)
 * ============================
 */
router.patch("/:id/status", authenticateToken, requireRole(["admin"]), async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  if (typeof isActive !== "boolean") {
    return res.status(400).json({ message: "isActive must be true or false" });
  }

  try {
    await poolConnect;
    console.log(`Connected to DB - Updating status for user ID ${id}`);

    const result = await pool.request()
      .input("id", sql.Int, id)
      .input("status", sql.NVarChar(20), isActive ? "active" : "inactive")
      .query(`
        UPDATE Users 
        SET status = @status, updated_at = GETDATE() 
        WHERE id = @id;

        SELECT id, username, status, updated_at FROM Users WHERE id = @id;
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      message: "User status updated successfully",
      user: result.recordset[0]
    });
  } catch (error) {
    console.error("Error updating user status:", error);
    console.error("SQL error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

/**
 * ============================
 * Delete user (Admin only)
 * ============================
 */
router.delete("/:id", authenticateToken, requireRole(["admin"]), async (req, res) => {
  const { id } = req.params;

  try {
    await poolConnect;
    console.log(`Connected to DB - Deleting user ID ${id}`);

    const result = await pool.request()
      .input("id", sql.Int, id)
      .query(`
        DELETE FROM Users 
        OUTPUT deleted.id, deleted.username 
        WHERE id = @id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      message: "User deleted successfully",
      user: result.recordset[0]
    });
  } catch (error) {
    console.error("Error deleting user:", error);
    console.error("SQL error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

module.exports = router;
