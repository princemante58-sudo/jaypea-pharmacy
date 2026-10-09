const db = require('../config/db');

function dateFilter(from_date, to_date, column = 's.created_at') {
  let clause = '';
  const params = [];
  if (from_date) {
    params.push(from_date);
    clause += ` AND ${column} >= $${params.length}`;
  }
  if (to_date) {
    params.push(to_date + ' 23:59:59');
    clause += ` AND ${column} <= $${params.length}`;
  }
  return { clause, params };
}

async function salesReport(req, res, next) {
  try {
    const { from_date, to_date } = req.query;
    const { clause, params } = dateFilter(from_date, to_date);

    const summaryResult = await db.query(
      `SELECT
        COALESCE(SUM(s.grand_total), 0) AS revenue,
        COALESCE(SUM((SELECT SUM(si.cost_price_at_sale * si.quantity) FROM sale_items si WHERE si.sale_id = s.id)), 0) AS cost_of_goods,
        COUNT(*) AS transaction_count
       FROM sales s
       WHERE s.status = 'COMPLETED' ${clause}`,
      params
    );

    const expensesResult = await db.query(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM expenses e WHERE 1=1
       ${from_date ? ' AND e.expense_date >= $1' : ''}
       ${to_date ? ` AND e.expense_date <= $${from_date ? 2 : 1}` : ''}`,
      [from_date, to_date].filter(Boolean)
    );

    const paymentMethodsResult = await db.query(
      `SELECT p.method, COALESCE(SUM(p.amount), 0) AS total
       FROM payments p
       JOIN sales s ON s.id = p.sale_id
       WHERE s.status = 'COMPLETED' ${clause}
       GROUP BY p.method ORDER BY total DESC`,
      params
    );

    const bestSellersResult = await db.query(
      `SELECT m.name, SUM(si.quantity) AS units_sold, SUM(si.total) AS revenue
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       JOIN medicines m ON m.id = si.medicine_id
       WHERE s.status = 'COMPLETED' ${clause}
       GROUP BY m.id, m.name
       ORDER BY units_sold DESC LIMIT 10`,
      params
    );

    const revenue = Number(summaryResult.rows[0].revenue);
    const costOfGoods = Number(summaryResult.rows[0].cost_of_goods);
    const expenses = Number(expensesResult.rows[0].total);
    const grossProfit = revenue - costOfGoods;
    const netProfit = grossProfit - expenses;

    res.json({
      revenue,
      cost_of_goods: costOfGoods,
      gross_profit: grossProfit,
      expenses,
      estimated_net_profit: netProfit,
      transaction_count: Number(summaryResult.rows[0].transaction_count),
      payment_methods: paymentMethodsResult.rows,
      best_sellers: bestSellersResult.rows,
    });
  } catch (err) {
    next(err);
  }
}

async function inventoryReport(req, res, next) {
  try {
    const result = await db.query(
      `SELECT medicine_code, name, form, quantity, reorder_level, selling_price, cost_price, expiry_date,
        CASE WHEN quantity <= reorder_level THEN true ELSE false END AS is_low_stock,
        CASE WHEN expiry_date < CURRENT_DATE THEN true ELSE false END AS is_expired
       FROM medicines WHERE status = 'ACTIVE' ORDER BY name ASC`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

async function salesLedger(req, res, next) {
  try {
    const { from_date, to_date } = req.query;
    const { clause, params } = dateFilter(from_date, to_date);
    const result = await db.query(
      `SELECT s.sale_number, i.invoice_number, s.created_at, u.username AS cashier, s.subtotal, s.discount, s.grand_total, s.status
       FROM sales s
       LEFT JOIN invoices i ON i.sale_id = s.id
       LEFT JOIN users u ON u.id = s.cashier_id
       WHERE 1=1 ${clause}
       ORDER BY s.created_at DESC`,
      params
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

module.exports = { salesReport, inventoryReport, salesLedger };
