const db = require('../config/db');
const { hashPassword } = require('../utils/password');

async function listUsers(req, res, next) {
  try {
    const result = await db.query(
      `SELECT u.id, u.username, u.email, u.is_active, u.last_login, u.created_at,
              r.name AS role, e.first_name, e.last_name, e.position, e.status AS employee_status
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN employees e ON e.user_id = u.id
       ORDER BY u.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

async function createWorker(req, res, next) {
  const client = await db.pool.connect();
  try {
    const { username, email, password, first_name, last_name, position } = req.body;

    if (!username || !password || !first_name) {
      return res.status(400).json({ error: 'username, password, and first_name are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    await client.query('BEGIN');

    const roleResult = await client.query(`SELECT id FROM roles WHERE name = 'WORKER'`);
    const roleId = roleResult.rows[0].id;

    const passwordHash = await hashPassword(password);

    const userInsert = await client.query(
      `INSERT INTO users (username, email, password_hash, role_id, is_active)
       VALUES ($1,$2,$3,$4,true) RETURNING id, username, email`,
      [username, email || null, passwordHash, roleId]
    );
    const newUserId = userInsert.rows[0].id;

    await client.query(
      `INSERT INTO employees (user_id, first_name, last_name, position, status)
       VALUES ($1,$2,$3,$4,'ACTIVE')`,
      [newUserId, first_name, last_name || null, position || null]
    );

    await client.query(
      `INSERT INTO system_logs (user_id, action, description, related_table, related_id)
       VALUES ($1, 'CREATE_WORKER', $2, 'users', $3)`,
      [req.user.id, `Created worker account: ${username}`, newUserId]
    );

    await client.query('COMMIT');
    res.status(201).json(userInsert.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    next(err);
  } finally {
    client.release();
  }
}

async function toggleUserActive(req, res, next) {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    if (Number(id) === req.user.id) {
      return res.status(400).json({ error: 'You cannot disable your own account' });
    }

    const result = await db.query(
      `UPDATE users SET is_active = $1 WHERE id = $2 RETURNING id, username, is_active`,
      [is_active, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    await db.query(
      `UPDATE employees SET status = $1 WHERE user_id = $2`,
      [is_active ? 'ACTIVE' : 'DISABLED', id]
    );

    await db.query(
      `INSERT INTO system_logs (user_id, action, description, related_table, related_id)
       VALUES ($1, 'TOGGLE_WORKER_STATUS', $2, 'users', $3)`,
      [req.user.id, `${is_active ? 'Enabled' : 'Disabled'} account: ${result.rows[0].username}`, id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { id } = req.params;
    const { new_password } = req.body;

    if (!new_password || new_password.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    const passwordHash = await hashPassword(new_password);

    const result = await db.query(
      `UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING id, username`,
      [passwordHash, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    await db.query(
      `INSERT INTO system_logs (user_id, action, description, related_table, related_id)
       VALUES ($1, 'RESET_PASSWORD', $2, 'users', $3)`,
      [req.user.id, `Reset password for: ${result.rows[0].username}`, id]
    );

    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers, createWorker, toggleUserActive, resetPassword };
