const db = require('../config/db');

async function listPrescriptions(req, res, next) {
  try {
    const { status, customer_id } = req.query;
    let query = `SELECT p.*, c.first_name, c.last_name, u.username AS authorized_worker
                 FROM prescriptions p
                 LEFT JOIN customers c ON c.id = p.customer_id
                 LEFT JOIN users u ON u.id = p.authorized_worker_id
                 WHERE 1=1`;
    const params = [];
    if (status) {
      params.push(status);
      query += ` AND p.status = $${params.length}`;
    }
    if (customer_id) {
      params.push(customer_id);
      query += ` AND p.customer_id = $${params.length}`;
    }
    query += ` ORDER BY p.created_at DESC`;

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

async function createPrescription(req, res, next) {
  try {
    const { customer_id, doctor_name, prescription_date, drug_name, prescription_info, notes } = req.body;

    if (!prescription_info) {
      return res.status(400).json({ error: 'prescription_info is required' });
    }

    const result = await db.query(
      `INSERT INTO prescriptions
        (customer_id, authorized_worker_id, doctor_name, prescription_date, drug_name, prescription_info, status, notes)
       VALUES ($1,$2,$3,$4,$5,$6,'PENDING',$7) RETURNING *`,
      [customer_id || null, req.user.id, doctor_name || null, prescription_date || null, drug_name || null, prescription_info, notes || null]
    );

    await db.query(
      `INSERT INTO system_logs (user_id, action, description, related_table, related_id)
       VALUES ($1, 'CREATE_PRESCRIPTION', $2, 'prescriptions', $3)`,
      [req.user.id, `Recorded prescription for review`, result.rows[0].id]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
}

async function updatePrescriptionStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const validStatuses = ['PENDING', 'APPROVED', 'REJECTED', 'DISPENSED'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${validStatuses.join(', ')}` });
    }

    const result = await db.query(
      `UPDATE prescriptions SET status = $1, notes = COALESCE($2, notes), authorized_worker_id = $3
       WHERE id = $4 RETURNING *`,
      [status, notes, req.user.id, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Prescription not found' });
    }

    await db.query(
      `INSERT INTO system_logs (user_id, action, description, related_table, related_id)
       VALUES ($1, 'UPDATE_PRESCRIPTION', $2, 'prescriptions', $3)`,
      [req.user.id, `Prescription status changed to ${status}`, id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
}

module.exports = { listPrescriptions, createPrescription, updatePrescriptionStatus };
