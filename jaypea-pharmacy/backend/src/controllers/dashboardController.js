const db = require('../config/db');

async function bossDashboard(req, res, next) {
  try {
    const todaySalesResult = await db.query(
      `SELECT COALESCE(SUM(grand_total), 0) AS total, COUNT(*) AS transaction_count
       FROM sales WHERE created_at::date = CURRENT_DATE AND status = 'COMPLETED'`
    );

    const todayProfitResult = await db.query(
      `SELECT COALESCE(SUM((si.unit_price - si.cost_price_at_sale) * si.quantity - si.discount), 0) AS profit
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       WHERE s.created_at::date = CURRENT_DATE AND s.status = 'COMPLETED'`
    );

    const todayExpensesResult = await db.query(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM expenses WHERE expense_date = CURRENT_DATE`
    );

    const productsSoldResult = await db.query(
      `SELECT COALESCE(SUM(si.quantity), 0) AS total
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       WHERE s.created_at::date = CURRENT_DATE AND s.status = 'COMPLETED'`
    );

    const lowStockResult = await db.query(
      `SELECT id, name, quantity, reorder_level FROM medicines
       WHERE quantity <= reorder_level AND status = 'ACTIVE'
       ORDER BY quantity ASC LIMIT 20`
    );

    const expiringSoonResult = await db.query(
      `SELECT id, name, expiry_date, quantity FROM medicines
       WHERE expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'
       AND status = 'ACTIVE'
       ORDER BY expiry_date ASC LIMIT 20`
    );

    const expiredResult = await db.query(
      `SELECT id, name, expiry_date, quantity FROM medicines
       WHERE expiry_date < CURRENT_DATE AND status = 'ACTIVE'
       ORDER BY expiry_date ASC LIMIT 20`
    );

    const recentSalesResult = await db.query(
      `SELECT s.id, s.sale_number, s.grand_total, s.created_at, u.username AS cashier_name
       FROM sales s LEFT JOIN users u ON u.id = s.cashier_id
       ORDER BY s.created_at DESC LIMIT 10`
    );

    const recentPurchasesResult = await db.query(
      `SELECT p.id, p.purchase_number, p.total_cost, p.created_at, s.company_name AS supplier_name
       FROM purchases p LEFT JOIN suppliers s ON s.id = p.supplier_id
       ORDER BY p.created_at DESC LIMIT 10`
    );

    const recentActivityResult = await db.query(
      `SELECT sl.id, sl.action, sl.description, sl.created_at, u.username
       FROM system_logs sl LEFT JOIN users u ON u.id = sl.user_id
       ORDER BY sl.created_at DESC LIMIT 15`
    );

    res.json({
      today_sales: Number(todaySalesResult.rows[0].total),
      today_transactions: Number(todaySalesResult.rows[0].transaction_count),
      today_estimated_profit: Number(todayProfitResult.rows[0].profit),
      today_expenses: Number(todayExpensesResult.rows[0].total),
      products_sold_today: Number(productsSoldResult.rows[0].total),
      low_stock: lowStockResult.rows,
      expiring_soon: expiringSoonResult.rows,
      expired: expiredResult.rows,
      recent_sales: recentSalesResult.rows,
      recent_purchases: recentPurchasesResult.rows,
      recent_activity: recentActivityResult.rows
    });
  } catch (err) {
    next(err);
  }
}

async function workerDashboard(req, res, next) {
  try {
    const todaySalesResult = await db.query(
      `SELECT COALESCE(SUM(grand_total), 0) AS total, COUNT(*) AS transaction_count
       FROM sales WHERE created_at::date = CURRENT_DATE AND cashier_id = $1 AND status = 'COMPLETED'`,
      [req.user.id]
    );

    const lowStockResult = await db.query(
      `SELECT id, name, quantity, reorder_level FROM medicines
       WHERE quantity <= reorder_level AND status = 'ACTIVE'
       ORDER BY quantity ASC LIMIT 20`
    );

    const inventorySummaryResult = await db.query(
      `SELECT COUNT(*) AS total_medicines, COALESCE(SUM(quantity), 0) AS total_units
       FROM medicines WHERE status = 'ACTIVE'`
    );

    const myRecentSalesResult = await db.query(
      `SELECT s.id, s.sale_number, s.grand_total, s.created_at
       FROM sales s WHERE s.cashier_id = $1
       ORDER BY s.created_at DESC LIMIT 10`,
      [req.user.id]
    );

    res.json({
      my_sales_today: Number(todaySalesResult.rows[0].total),
      my_transactions_today: Number(todaySalesResult.rows[0].transaction_count),
      low_stock: lowStockResult.rows,
      inventory_summary: inventorySummaryResult.rows[0],
      my_recent_sales: myRecentSalesResult.rows
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { bossDashboard, workerDashboard };
