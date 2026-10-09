const db = require('../config/db');

async function listAuditLogs(req, res, next) {
  try {
    const { user_id, action, from_date, to_date, search } = req.query;
    let query = `SELECT sl.*, u.username
                 FROM system_logs sl
                 LEFT JOIN users u ON u.id = sl.user_id
                 WHERE 1=1`;
    const params = [];

    if (user_id) {
      params.push(user_id);
      query += ` AND sl.user_id = $${params.length}`;
    }
    if (action) {
      params.push(action);
      query += ` AND sl.action = $${params.length}`;
    }
    if (from_date) {
      params.push(from_date);
      query += ` AND sl.created_at >= $${params.length}`;
    }
    if (to_date) {
      params.push(to_date + ' 23:59:59');
      query += ` AND sl.created_at <= $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (sl.description ILIKE $${params.length} OR u.username ILIKE $${params.length})`;
    }

    query += ` ORDER BY sl.created_at DESC LIMIT 300`;

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

async function listActions(req, res, next) {
  try {
    const result = await db.query(`SELECT DISTINCT action FROM system_logs ORDER BY action ASC`);
    res.json(result.rows.map((r) => r.action));
  } catch (err) {
    next(err);
  }
}

module.exports = { listAuditLogs, listActions };
