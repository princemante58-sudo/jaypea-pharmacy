const db = require('../config/db');

async function createSale(req, res, next) {
  const client = await db.pool.connect();
  try {
    const { customer_id, items, payments, discount = 0 } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'items array is required and cannot be empty' });
    }
    if (!payments || !Array.isArray(payments) || payments.length === 0) {
      return res.status(400).json({ error: 'payments array is required and cannot be empty' });
    }

    await client.query('BEGIN');

    const settingsResult = await client.query('SELECT allow_negative_stock FROM pharmacy_settings LIMIT 1');
    const allowNegative = settingsResult.rows[0]?.allow_negative_stock || false;

    let subtotal = 0;
    const preparedItems = [];

    for (const item of items) {
      const { medicine_id, quantity, discount: itemDiscount = 0 } = item;
      if (!medicine_id || !quantity || quantity <= 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Each item needs a valid medicine_id and quantity > 0' });
      }

      const medResult = await client.query(
        'SELECT id, name, selling_price, cost_price, quantity FROM medicines WHERE id = $1 FOR UPDATE',
        [medicine_id]
      );
      if (medResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: `Medicine ${medicine_id} not found` });
      }

      const medicine = medResult.rows[0];
      const newQuantity = medicine.quantity - quantity;

      if (newQuantity < 0 && !allowNegative) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `Not enough stock for ${medicine.name}. Available: ${medicine.quantity}` });
      }

      const unitPrice = item.unit_price != null ? item.unit_price : medicine.selling_price;
      const lineTotal = (unitPrice * quantity) - itemDiscount;
      subtotal += lineTotal;

      preparedItems.push({
        medicine_id, quantity, unitPrice, itemDiscount, lineTotal,
        costPriceAtSale: medicine.cost_price, previousQuantity: medicine.quantity, newQuantity, medicineName: medicine.name
      });
    }

    const grandTotal = subtotal - discount;

    const totalPayments = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    if (Math.abs(totalPayments - grandTotal) > 0.01) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: `Payment total (${totalPayments}) does not match grand total (${grandTotal})` });
    }

    const saleInsert = await client.query(
      `INSERT INTO sales (sale_number, customer_id, cashier_id, subtotal, discount, grand_total, status)
       VALUES ('TEMP', $1, $2, $3, $4, $5, 'COMPLETED') RETURNING id`,
      [customer_id || null, req.user.id, subtotal, discount, grandTotal]
    );
    const saleId = saleInsert.rows[0].id;
    const saleNumber = `SALE-${String(saleId).padStart(6, '0')}`;
    await client.query('UPDATE sales SET sale_number = $1 WHERE id = $2', [saleNumber, saleId]);

    for (const pi of preparedItems) {
      await client.query(
        `INSERT INTO sale_items (sale_id, medicine_id, quantity, unit_price, discount, cost_price_at_sale, total)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [saleId, pi.medicine_id, pi.quantity, pi.unitPrice, pi.itemDiscount, pi.costPriceAtSale, pi.lineTotal]
      );

      await client.query('UPDATE medicines SET quantity = $1 WHERE id = $2', [pi.newQuantity, pi.medicine_id]);

      await client.query(
        `INSERT INTO stock_movements
          (medicine_id, previous_quantity, quantity_changed, new_quantity, reason, notes, performed_by)
         VALUES ($1,$2,$3,$4,'SALE',$5,$6)`,
        [pi.medicine_id, pi.previousQuantity, -pi.quantity, pi.newQuantity, `Sold via ${saleNumber}`, req.user.id]
      );
    }

    for (const p of payments) {
      await client.query(
        `INSERT INTO payments (sale_id, method, amount, reference) VALUES ($1,$2,$3,$4)`,
        [saleId, p.method, p.amount, p.reference || null]
      );
    }

    const invoiceInsert = await client.query(
      `INSERT INTO invoices (invoice_number, sale_id) VALUES ('TEMP', $1) RETURNING id`,
      [saleId]
    );
    const invoiceId = invoiceInsert.rows[0].id;
    const invoiceNumber = `INV-${String(invoiceId).padStart(6, '0')}`;
    await client.query('UPDATE invoices SET invoice_number = $1 WHERE id = $2', [invoiceNumber, invoiceId]);

    await client.query(
      `INSERT INTO system_logs (user_id, action, description, related_table, related_id)
       VALUES ($1, 'CREATE_SALE', $2, 'sales', $3)`,
      [req.user.id, `Created sale ${saleNumber}, total GHS ${grandTotal}`, saleId]
    );

    await client.query('COMMIT');

    const fullSale = await db.query(
      `SELECT s.*, i.invoice_number FROM sales s LEFT JOIN invoices i ON i.sale_id = s.id WHERE s.id = $1`,
      [saleId]
    );

    res.status(201).json({
      sale: fullSale.rows[0],
      items: preparedItems.map(pi => ({
        medicine_id: pi.medicine_id, medicine_name: pi.medicineName,
        quantity: pi.quantity, unit_price: pi.unitPrice, discount: pi.itemDiscount, total: pi.lineTotal
      }))
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function listSales(req, res, next) {
  try {
    const { from_date, to_date } = req.query;
    let query = `SELECT s.*, i.invoice_number, u.username AS cashier_name
                 FROM sales s
                 LEFT JOIN invoices i ON i.sale_id = s.id
                 LEFT JOIN users u ON u.id = s.cashier_id
                 WHERE 1=1`;
    const params = [];
    if (from_date) {
      params.push(from_date);
      query += ` AND s.created_at >= $${params.length}`;
    }
    if (to_date) {
      params.push(to_date);
      query += ` AND s.created_at <= $${params.length}`;
    }
    query += ' ORDER BY s.created_at DESC';
    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

async function getSale(req, res, next) {
  try {
    const { id } = req.params;
    const saleResult = await db.query(
      `SELECT s.*, i.invoice_number, u.username AS cashier_name
       FROM sales s
       LEFT JOIN invoices i ON i.sale_id = s.id
       LEFT JOIN users u ON u.id = s.cashier_id
       WHERE s.id = $1`,
      [id]
    );
    if (saleResult.rows.length === 0) {
      return res.status(404).json({ error: 'Sale not found' });
    }

    const itemsResult = await db.query(
      `SELECT si.*, m.name AS medicine_name FROM sale_items si
       JOIN medicines m ON m.id = si.medicine_id WHERE si.sale_id = $1`,
      [id]
    );
    const paymentsResult = await db.query('SELECT * FROM payments WHERE sale_id = $1', [id]);

    res.json({
      sale: saleResult.rows[0],
      items: itemsResult.rows,
      payments: paymentsResult.rows
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { createSale, listSales, getSale };
