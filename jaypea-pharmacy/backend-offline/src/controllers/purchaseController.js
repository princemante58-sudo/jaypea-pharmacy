const db = require('../config/db');

async function createPurchase(req, res, next) {
  const client = await db.pool.connect();
  try {
    const { supplier_id, items, notes, payment_status = 'UNPAID' } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'items array is required and cannot be empty' });
    }

    await client.query('BEGIN');

    let totalCost = 0;
    const preparedItems = [];

    for (const item of items) {
      const { medicine_id, quantity, unit_cost, batch_number, expiry_date } = item;
      if (!medicine_id || !quantity || quantity <= 0 || unit_cost == null) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Each item needs medicine_id, quantity > 0, and unit_cost' });
      }

      const medResult = await client.query(
        'SELECT id, name, quantity, cost_price FROM medicines WHERE id = $1 FOR UPDATE',
        [medicine_id]
      );
      if (medResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: `Medicine ${medicine_id} not found` });
      }

      const medicine = medResult.rows[0];
      const lineCost = unit_cost * quantity;
      totalCost += lineCost;

      preparedItems.push({
        medicine_id, quantity, unit_cost, lineCost, batch_number, expiry_date,
        previousQuantity: medicine.quantity, newQuantity: medicine.quantity + quantity, medicineName: medicine.name
      });
    }

    const purchaseInsert = await client.query(
      `INSERT INTO purchases (purchase_number, supplier_id, employee_id, total_cost, payment_status, notes)
       VALUES ('TEMP', $1, $2, $3, $4, $5) RETURNING id`,
      [supplier_id || null, req.user.id, totalCost, payment_status, notes]
    );
    const purchaseId = purchaseInsert.rows[0].id;
    const purchaseNumber = `PUR-${String(purchaseId).padStart(6, '0')}`;
    await client.query('UPDATE purchases SET purchase_number = $1 WHERE id = $2', [purchaseNumber, purchaseId]);

    for (const pi of preparedItems) {
      await client.query(
        `INSERT INTO purchase_items (purchase_id, medicine_id, quantity, unit_cost, total_cost, batch_number, expiry_date)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [purchaseId, pi.medicine_id, pi.quantity, pi.unit_cost, pi.lineCost, pi.batch_number, pi.expiry_date]
      );

      await client.query(
        `UPDATE medicines SET quantity = $1, cost_price = $2,
          batch_number = COALESCE($3, batch_number), expiry_date = COALESCE($4, expiry_date)
         WHERE id = $5`,
        [pi.newQuantity, pi.unit_cost, pi.batch_number, pi.expiry_date, pi.medicine_id]
      );

      await client.query(
        `INSERT INTO medicine_batches (medicine_id, batch_number, quantity, cost_price, expiry_date, supplier_id)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [pi.medicine_id, pi.batch_number || 'N/A', pi.quantity, pi.unit_cost, pi.expiry_date, supplier_id || null]
      );

      await client.query(
        `INSERT INTO stock_movements
          (medicine_id, previous_quantity, quantity_changed, new_quantity, reason, notes, performed_by)
         VALUES ($1,$2,$3,$4,'NEW_STOCK',$5,$6)`,
        [pi.medicine_id, pi.previousQuantity, pi.quantity, pi.newQuantity, `Received via ${purchaseNumber}`, req.user.id]
      );
    }

    await client.query(
      `INSERT INTO system_logs (user_id, action, description, related_table, related_id)
       VALUES ($1, 'CREATE_PURCHASE', $2, 'purchases', $3)`,
      [req.user.id, `Created purchase ${purchaseNumber}, total GHS ${totalCost}`, purchaseId]
    );

    await client.query('COMMIT');

    res.status(201).json({
      purchase_number: purchaseNumber,
      total_cost: totalCost,
      items: preparedItems.map(pi => ({
        medicine_id: pi.medicine_id, medicine_name: pi.medicineName,
        quantity: pi.quantity, unit_cost: pi.unit_cost, total_cost: pi.lineCost
      }))
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function listPurchases(req, res, next) {
  try {
    const { from_date, to_date, supplier_id } = req.query;
    let query = `SELECT p.*, s.company_name AS supplier_name, u.username AS employee_name
                 FROM purchases p
                 LEFT JOIN suppliers s ON s.id = p.supplier_id
                 LEFT JOIN users u ON u.id = p.employee_id
                 WHERE 1=1`;
    const params = [];
    if (from_date) {
      params.push(from_date);
      query += ` AND p.purchase_date >= $${params.length}`;
    }
    if (to_date) {
      params.push(to_date);
      query += ` AND p.purchase_date <= $${params.length}`;
    }
    if (supplier_id) {
      params.push(supplier_id);
      query += ` AND p.supplier_id = $${params.length}`;
    }
    query += ' ORDER BY p.created_at DESC';
    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

async function getPurchase(req, res, next) {
  try {
    const { id } = req.params;
    const purchaseResult = await db.query(
      `SELECT p.*, s.company_name AS supplier_name, u.username AS employee_name
       FROM purchases p
       LEFT JOIN suppliers s ON s.id = p.supplier_id
       LEFT JOIN users u ON u.id = p.employee_id
       WHERE p.id = $1`,
      [id]
    );
    if (purchaseResult.rows.length === 0) {
      return res.status(404).json({ error: 'Purchase not found' });
    }
    const itemsResult = await db.query(
      `SELECT pi.*, m.name AS medicine_name FROM purchase_items pi
       JOIN medicines m ON m.id = pi.medicine_id WHERE pi.purchase_id = $1`,
      [id]
    );
    res.json({ purchase: purchaseResult.rows[0], items: itemsResult.rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { createPurchase, listPurchases, getPurchase };
