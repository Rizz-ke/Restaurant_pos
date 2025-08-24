// database/init.js
const { sql, poolPromise } = require('./db');
const bcrypt = require('bcryptjs');

const initializeDatabase = async () => {
  try {
    const pool = await poolPromise;
    const request = pool.request();

    const tableQueries = `
    IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='users' AND xtype='U')
    CREATE TABLE users (
      id INT IDENTITY(1,1) PRIMARY KEY,
      username NVARCHAR(255) UNIQUE NOT NULL,
      email NVARCHAR(255) UNIQUE NOT NULL,
      password NVARCHAR(255) NOT NULL,
      role NVARCHAR(50) DEFAULT 'cashier',
      first_name NVARCHAR(255) NOT NULL,
      last_name NVARCHAR(255) NOT NULL,
      is_active BIT DEFAULT 1,
      created_at DATETIME DEFAULT GETDATE(),
      updated_at DATETIME DEFAULT GETDATE()
    );

    IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='products' AND xtype='U')
    CREATE TABLE products (
      id INT IDENTITY(1,1) PRIMARY KEY,
      name NVARCHAR(255) NOT NULL,
      description NVARCHAR(MAX),
      price DECIMAL(10,2) NOT NULL,
      category NVARCHAR(255) NOT NULL,
      image_url NVARCHAR(MAX),
      is_active BIT DEFAULT 1,
      stock_quantity INT DEFAULT 0,
      created_at DATETIME DEFAULT GETDATE(),
      updated_at DATETIME DEFAULT GETDATE()
    );

    IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='orders' AND xtype='U')
    CREATE TABLE orders (
      id INT IDENTITY(1,1) PRIMARY KEY,
      order_number NVARCHAR(255) UNIQUE NOT NULL,
      cashier_id INT NOT NULL,
      customer_name NVARCHAR(255),
      customer_phone NVARCHAR(255),
      total_amount DECIMAL(10,2) NOT NULL,
      payment_method NVARCHAR(100) NOT NULL,
      payment_status NVARCHAR(100) DEFAULT 'pending',
      mpesa_transaction_id NVARCHAR(255),
      status NVARCHAR(100) DEFAULT 'completed',
      created_at DATETIME DEFAULT GETDATE(),
      FOREIGN KEY (cashier_id) REFERENCES users(id)
    );

    IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='order_items' AND xtype='U')
    CREATE TABLE order_items (
      id INT IDENTITY(1,1) PRIMARY KEY,
      order_id INT NOT NULL,
      product_id INT NOT NULL,
      quantity INT NOT NULL,
      unit_price DECIMAL(10,2) NOT NULL,
      total_price DECIMAL(10,2) NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='payment_transactions' AND xtype='U')
    CREATE TABLE payment_transactions (
      id INT IDENTITY(1,1) PRIMARY KEY,
      order_id INT NOT NULL,
      transaction_id NVARCHAR(255) UNIQUE,
      payment_method NVARCHAR(100) NOT NULL,
      amount DECIMAL(10,2) NOT NULL,
      status NVARCHAR(100) DEFAULT 'pending',
      mpesa_receipt_number NVARCHAR(255),
      phone_number NVARCHAR(255),
      created_at DATETIME DEFAULT GETDATE(),
      FOREIGN KEY (order_id) REFERENCES orders(id)
    );
    `;

    await request.batch(tableQueries);
    console.log('✔ Tables created successfully (if not existed)');

    const defaultPassword = bcrypt.hashSync('admin123', 10);
    await request.query(`
      IF NOT EXISTS (SELECT * FROM users WHERE username = 'admin')
      INSERT INTO users (username, email, password, role, first_name, last_name)
      VALUES ('admin', 'admin@restaurant.com', '${defaultPassword}', 'admin', 'System', 'Administrator')
    `);

    const products = [
      ['Chicken Burger', 'Juicy grilled chicken burger with fries', 12.99, 'Main Course', 'https://images.pexels.com/photos/1633578/pexels-photo-1633578.jpeg'],
      ['Beef Pizza', 'Classic beef pizza with cheese and vegetables', 15.99, 'Main Course', 'https://images.pexels.com/photos/315755/pexels-photo-315755.jpeg'],
      ['Caesar Salad', 'Fresh Caesar salad with croutons and dressing', 8.99, 'Salads', 'https://images.pexels.com/photos/2097090/pexels-photo-2097090.jpeg'],
      ['Chocolate Cake', 'Rich chocolate cake slice', 6.99, 'Desserts', 'https://images.pexels.com/photos/291528/pexels-photo-291528.jpeg'],
      ['Coffee', 'Freshly brewed coffee', 3.99, 'Beverages', 'https://images.pexels.com/photos/312418/pexels-photo-312418.jpeg'],
      ['Orange Juice', 'Fresh orange juice', 4.99, 'Beverages', 'https://images.pexels.com/photos/51947/pexels-photo-51947.jpeg']
    ];

    for (let p of products) {
      await request.query(`
        IF NOT EXISTS (SELECT * FROM products WHERE name = '${p[0].replace(/'/g, "''")}' )
        INSERT INTO products (name, description, price, category, image_url, stock_quantity)
        VALUES (N'${p[0].replace(/'/g, "''")}', N'${p[1].replace(/'/g, "''")}', ${p[2]}, N'${p[3]}', N'${p[4]}', 100)
      `);
    }

    console.log('✔ Default admin and sample products added');
  } catch (err) {
    console.error('❌ Database initialization failed:', err);
  }
};

module.exports = { initializeDatabase };
