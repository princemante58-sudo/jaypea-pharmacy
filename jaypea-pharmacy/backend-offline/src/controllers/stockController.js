const db = require('../config/db');

const VALID_REASONS = ['NEW_STOCK', 'ADJUSTMENT', 'DAMAGED', 'EXPIRED', 'RETURNED', 'CORRECTION'];

async function changeStock(req, res, next) {
  const client = await db.pool.connect();
  try {
    const { medicine_id, quantity_changed, reason, notes } = req.body;

    if (!medicine_id || quantity_changed == null || !reason) {
      return res.status(400).json({ error: 'medicine_id, quantity_changed, and reason are required' });
    }
    if (!VALID_REASONS.includes(reason)) {
      return res.status(400).json({ error: `reason must be one of: ${VALID_REASONS.join(', ')}` });
    }

    await client.query('BEGIN');

    const medResult = await client.query('SELECT quantity FROM medicines WHERE id = $1 FOR UPDATE', [medicine_id]);
    if (medResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Medicine not found' });
    }

    const previousQuantity = medResult.rows[0].quantity;
    const newQuantity = previousQuantity + Number(quantity_changed);

    if (newQuantity < 0) {
      const settingsResult = await client.query('SELECT allow_negative_stock FROM pharmacy_settings LIMIT 1');
      const allowNegative = settingsResult.rows[0]?.allow_negative_stock || false;
      if (!allowNegative) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'This would reduce stock below zero, which is not allowed' });
      }
    }

    await client.query('UPDATE medicines SET quantity = $1 WHERE id = $2', [newQuantity, medicine_id]);

    const movementResult = await client.query(
      `INSERT INTO stock_movements
        (medicine_id, previous_quantity, quantity_changed, new_quantity, reason, notes, performed_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [medicine_id, previousQuantity, quantity_changed, newQuantity, reason, notes, req.user.id]
    );

    await client.query(
      `INSERT INTO system_logs (user_id, action, description, related_table, related_id)
       VALUES ($1, 'STOCK_CHANGE', $2, 'medicines', $3)`,
      [req.user.id, `${reason}: ${quantity_changed > 0 ? '+' : ''}${quantity_changed} on medicine #${medicine_id}`, medicine_id]
    );

    await client.query('COMMIT');
    res.status(201).json(movementResult.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function listMovements(req, res, next) {
  try {
    const { medicine_id } = req.query;
    let query = `SELECT sm.*, m.name AS medicine_name, u.username AS performed_by_username
                 FROM stock_movements sm
                 JOIN medicines m ON m.id = sm.medicine_id
                 LEFT JOIN users u ON u.id = sm.performed_by
                 WHERE 1=1`;
    const params = [];
    if (medicine_id) {
      params.push(medicine_id);
      query += ` AND sm.medicine_id = $${params.length}`;
    }
    query += ` ORDER BY sm.created_at DESC LIMIT 200`;

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

module.exports = { changeStock, listMovements };
