const sql = require('mssql');

const config = {
  user: 'sa',
  password: 'Switchs',
  server: 'localhost',
  database: 'restaurant_pos',
  options: {
    encrypt: true,
    trustServerCertificate: true
  }
};

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then(pool => {
    console.log('✅ Connected to SQL Server');
    return pool;
  })
  .catch(err => console.error('❌ Database Connection Failed!', err));

module.exports = {
  sql,
  poolPromise
};
