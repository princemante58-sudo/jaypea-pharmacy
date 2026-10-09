const db = require('../config/db');
const { comparePassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');

async function login(req, res, next) {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const result = await db.query(
      `SELECT u.id, u.username, u.password_hash, u.is_active, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.username = $1`,
      [username]
    );

    const user = result.rows[0];
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await comparePassword(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = signToken({ id: user.id, username: user.username, role: user.role });

    await db.query('UPDATE users SET last_login = now() WHERE id = $1', [user.id]);
    await db.query(
      `INSERT INTO system_logs (user_id, action, description) VALUES ($1, 'LOGIN', 'User logged in')`,
      [user.id]
    );

    res.json({
      token,
      user: { id: user.id, username: user.username, role: user.role },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { login };
