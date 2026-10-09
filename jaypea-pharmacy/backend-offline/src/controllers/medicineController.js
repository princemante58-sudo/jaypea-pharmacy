const db = require('../config/db');

function generateCode(id) {
  return `MED-${String(id).padStart(4, '0')}`;
}

async function listMedicines(req, res, next) {
  try {
    const { search, category_id, low_stock, expiry_status } = req.query;
    let query = `SELECT m.*, c.name AS category_name, s.company_name AS supplier_name
                 FROM medicines m
                 LEFT JOIN categories c ON c.id = m.category_id
                 LEFT JOIN suppliers s ON s.id = m.supplier_id
                 WHERE 1=1`;
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      query += ` AND (m.name ILIKE $${params.length} OR m.generic_name ILIKE $${params.length} OR m.medicine_code ILIKE $${params.length})`;
    }
    if (category_id) {
      params.push(category_id);
      query += ` AND m.category_id = $${params.length}`;
    }
    if (low_stock === 'true') {
      query += ` AND m.quantity <= m.reorder_level`;
    }
    if (expiry_status === 'expired') {
      query += ` AND m.expiry_date < CURRENT_DATE`;
    } else if (expiry_status === 'expiring_30') {
      query += ` AND m.expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'`;
    } else if (expiry_status === 'expiring_60') {
      query += ` AND m.expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '60 days'`;
    }

    query += ` ORDER BY m.name ASC`;

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

async function getMedicine(req, res, next) {
  try {
    const { id } = req.params;
    const result = await db.query(
      `SELECT m.*, c.name AS category_name, s.company_name AS supplier_name
       FROM medicines m
       LEFT JOIN categories c ON c.id = m.category_id
       LEFT JOIN suppliers s ON s.id = m.supplier_id
       WHERE m.id = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Medicine not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
}

async function createMedicine(req, res, next) {
  const client = await db.pool.connect();
  try {
    const {
      name, generic_name, brand, category_id, dosage, form,
      selling_price, cost_price, quantity = 0, reorder_level = 10,
      batch_number, manufacturing_date, expiry_date,
      prescription_required = false, supplier_id
    } = req.body;

    if (!name || !form || selling_price == null || cost_price == null) {
      return res.status(400).json({ error: 'name, form, selling_price, and cost_price are required' });
    }

    await client.query('BEGIN');

    const insertResult = await client.query(
      `INSERT INTO medicines
        (medicine_code, name, generic_name, brand, category_id, dosage, form,
         selling_price, cost_price, quantity, reorder_level, batch_number,
         manufacturing_date, expiry_date, prescription_required, supplier_id)
       VALUES ('TEMP', $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING id`,
      [name, generic_name, brand, category_id, dosage, form,
       selling_price, cost_price, quantity, reorder_level, batch_number,
       manufacturing_date, expiry_date, prescription_required, supplier_id]
    );

    const newId = insertResult.rows[0].id;
    const code = generateCode(newId);

    await client.query(`UPDATE medicines SET medicine_code = $1 WHERE id = $2`, [code, newId]);

    if (quantity > 0) {
      await client.query(
        `INSERT INTO stock_movements
          (medicine_id, previous_quantity, quantity_changed, new_quantity, reason, notes, performed_by)
         VALUES ($1, 0, $2, $2, 'NEW_STOCK', 'Initial stock on medicine creation', $3)`,
        [newId, quantity, req.user.id]
      );
    }

    await client.query(
      `INSERT INTO system_logs (user_id, action, description, related_table, related_id)
       VALUES ($1, 'ADD_MEDICINE', $2, 'medicines', $3)`,
      [req.user.id, `Added medicine: ${name}`, newId]
    );

    await client.query('COMMIT');

    const final = await db.query('SELECT * FROM medicines WHERE id = $1', [newId]);
    res.status(201).json(final.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function updateMedicine(req, res, next) {
  const client = await db.pool.connect();
  try {
    const { id } = req.params;
    const {
      name, generic_name, brand, category_id, dosage, form,
      selling_price, cost_price, reorder_level, batch_number,
      manufacturing_date, expiry_date, prescription_required, supplier_id
    } = req.body;

    const currentResult = await client.query('SELECT * FROM medicines WHERE id = $1', [id]);
    if (currentResult.rows.length === 0) {
      return res.status(404).json({ error: 'Medicine not found' });
    }
    const current = currentResult.rows[0];

    await client.query('BEGIN');

    let newSellingPrice = current.selling_price;
    if (selling_price != null && Number(selling_price) !== Number(current.selling_price)) {
      if (req.user.role !== 'BOSS') {
        await client.query('ROLLBACK');
        return res.status(403).json({ error: 'Only the BOSS can change medicine prices' });
      }
      newSellingPrice = selling_price;
      await client.query(
        `INSERT INTO price_history (medicine_id, old_price, new_price, changed_by)
         VALUES ($1, $2, $3, $4)`,
        [id, current.selling_price, selling_price, req.user.id]
      );
    }

    await client.query(
      `UPDATE medicines SET
        name = COALESCE($1, name),
        generic_name = COALESCE($2, generic_name),
        brand = COALESCE($3, brand),
        category_id = COALESCE($4, category_id),
        dosage = COALESCE($5, dosage),
        form = COALESCE($6, form),
        selling_price = $7,
        cost_price = COALESCE($8, cost_price),
        reorder_level = COALESCE($9, reorder_level),
        batch_number = COALESCE($10, batch_number),
        manufacturing_date = COALESCE($11, manufacturing_date),
        expiry_date = COALESCE($12, expiry_date),
        prescription_required = COALESCE($13, prescription_required),
        supplier_id = COALESCE($14, supplier_id)
       WHERE id = $15`,
      [name, generic_name, brand, category_id, dosage, form,
       newSellingPrice, cost_price, reorder_level, batch_number,
       manufacturing_date, expiry_date, prescription_required, supplier_id, id]
    );

    await client.query(
      `INSERT INTO system_logs (user_id, action, description, related_table, related_id)
       VALUES ($1, 'EDIT_MEDICINE', $2, 'medicines', $3)`,
      [req.user.id, `Edited medicine: ${current.name}`, id]
    );

    await client.query('COMMIT');

    const final = await db.query('SELECT * FROM medicines WHERE id = $1', [id]);
    res.json(final.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

module.exports = { listMedicines, getMedicine, createMedicine, updateMedicine };
