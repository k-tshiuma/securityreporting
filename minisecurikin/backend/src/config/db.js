import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'securikin_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test connection on startup
try {
  const connection = await pool.getConnection();
  console.log('Successfully connected to the MySQL database.');
  connection.release();
} catch (error) {
  console.error('Error connecting to the MySQL database on startup:', error.message);
  console.log('Please ensure the database exists and DDL is executed (see database_schema.md).');
}

export default pool;
