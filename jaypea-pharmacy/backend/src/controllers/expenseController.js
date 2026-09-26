const db = require('../config/db');

const VALID_CATEGORIES = ['ELECTRICITY','WATER','RENT','INTERNET','SALARIES','TRANSPORT','MAINTENANCE','STATIONERY','OTHER'];

async function listExpenses(req, res, next) {
  try {
    const { from_date, to_date, category } = req.query;
    let query = `SELECT e.*, u.username AS employee_name
                 FROM expenses e
                 LEFT JOIN users u ON u.id = e.employee_id
                 WHERE 1=1`;
    const params = [];
    if (from_date) {
      params.push(from_date);
      query += ` AND e.expense_date >= $${params.length}`;
    }
    if (to_date) {
      params.push(to_date);
      query += ` AND e.expense_date <= $${params.length}`;
    }
    if (category) {
      params.push(category);
      query += ` AND e.category = $${params.length}`;
    }
    query += ` ORDER BY e.expense_date DESC, e.created_at DESC`;

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

async function createExpense(req, res, next) {
  try {
    const { category, description, amount, expense_date } = req.body;

    if (!category || amount == null) {
      return res.status(400).json({ error: 'category and amount are required' });
    }
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(', ')}` });
    }

    const result = await db.query(
      `INSERT INTO expenses (category, description, amount, expense_date, employee_id)
       VALUES ($1,$2,$3,COALESCE($4, CURRENT_DATE),$5) RETURNING *`,
      [category, description || null, amount, expense_date || null, req.user.id]
    );

    await db.query(
      `INSERT INTO system_logs (user_id, action, description, related_table, related_id)
       VALUES ($1, 'CREATE_EXPENSE', $2, 'expenses', $3)`,
      [req.user.id, `Recorded expense: ${category} - GHS ${amount}`, result.rows[0].id]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
}

async function getExpenseSummary(req, res, next) {
  try {
    const { from_date, to_date } = req.query;
    let query = `SELECT category, SUM(amount) AS total FROM expenses WHERE 1=1`;
    const params = [];
    if (from_date) {
      params.push(from_date);
      query += ` AND expense_date >= $${params.length}`;
    }
    if (to_date) {
      params.push(to_date);
      query += ` AND expense_date <= $${params.length}`;
    }
    query += ` GROUP BY category ORDER BY total DESC`;

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

module.exports = { listExpenses, createExpense, getExpenseSummary };
