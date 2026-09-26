const db = require('../config/db');

async function getSettings(req, res, next) {
  try {
    const result = await db.query('SELECT * FROM pharmacy_settings LIMIT 1');
    res.json(result.rows[0] || null);
  } catch (err) {
    next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const {
      pharmacy_name, phone, email, address, gps_address,
      registration_info, invoice_footer, receipt_footer, allow_negative_stock
    } = req.body;

    const existing = await db.query('SELECT id FROM pharmacy_settings LIMIT 1');

    let result;
    if (existing.rows.length === 0) {
      result = await db.query(
        `INSERT INTO pharmacy_settings
          (pharmacy_name, phone, email, address, gps_address, registration_info, invoice_footer, receipt_footer, allow_negative_stock)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [pharmacy_name, phone, email, address, gps_address, registration_info, invoice_footer, receipt_footer, allow_negative_stock || false]
      );
    } else {
      result = await db.query(
        `UPDATE pharmacy_settings SET
          pharmacy_name = COALESCE($1, pharmacy_name),
          phone = COALESCE($2, phone),
          email = COALESCE($3, email),
          address = COALESCE($4, address),
          gps_address = COALESCE($5, gps_address),
          registration_info = COALESCE($6, registration_info),
          invoice_footer = COALESCE($7, invoice_footer),
          receipt_footer = COALESCE($8, receipt_footer),
          allow_negative_stock = COALESCE($9, allow_negative_stock)
         WHERE id = $10 RETURNING *`,
        [pharmacy_name, phone, email, address, gps_address, registration_info, invoice_footer, receipt_footer, allow_negative_stock, existing.rows[0].id]
      );
    }

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
}

module.exports = { getSettings, updateSettings };
