const db = require('../config/db');

async function listCustomers(req, res, next) {
  try {
    const { search } = req.query;
    let query = 'SELECT * FROM customers WHERE 1=1';
    const params = [];
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (first_name ILIKE $${params.length} OR last_name ILIKE $${params.length} OR phone ILIKE $${params.length})`;
    }
    query += ' ORDER BY created_at DESC';
    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

async function createCustomer(req, res, next) {
  try {
    const { first_name, last_name, phone, email, address } = req.body;
    if (!first_name) return res.status(400).json({ error: 'first_name is required' });
    const result = await db.query(
      `INSERT INTO customers (first_name, last_name, phone, email, address)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [first_name, last_name, phone, email, address]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
}

async function getCustomerHistory(req, res, next) {
  try {
    const { id } = req.params;
    const result = await db.query(
      `SELECT s.*, i.invoice_number
       FROM sales s
       LEFT JOIN invoices i ON i.sale_id = s.id
       WHERE s.customer_id = $1
       ORDER BY s.created_at DESC`,
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

module.exports = { listCustomers, createCustomer, getCustomerHistory };
