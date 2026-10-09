const db = require('../config/db');

async function listSuppliers(req, res, next) {
  try {
    const { search } = req.query;
    let query = 'SELECT * FROM suppliers WHERE 1=1';
    const params = [];
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (company_name ILIKE $${params.length} OR contact_person ILIKE $${params.length})`;
    }
    query += ' ORDER BY company_name ASC';
    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

async function createSupplier(req, res, next) {
  try {
    const { company_name, contact_person, phone, email, address } = req.body;
    if (!company_name) return res.status(400).json({ error: 'company_name is required' });
    const result = await db.query(
      `INSERT INTO suppliers (company_name, contact_person, phone, email, address)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [company_name, contact_person, phone, email, address]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
}

async function updateSupplier(req, res, next) {
  try {
    const { id } = req.params;
    const { company_name, contact_person, phone, email, address, status } = req.body;
    const result = await db.query(
      `UPDATE suppliers SET
        company_name = COALESCE($1, company_name),
        contact_person = COALESCE($2, contact_person),
        phone = COALESCE($3, phone),
        email = COALESCE($4, email),
        address = COALESCE($5, address),
        status = COALESCE($6, status)
       WHERE id = $7 RETURNING *`,
      [company_name, contact_person, phone, email, address, status, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Supplier not found' });
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
}

module.exports = { listSuppliers, createSupplier, updateSupplier };
