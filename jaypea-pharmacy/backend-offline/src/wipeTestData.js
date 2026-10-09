const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'data', 'jaypea.db');
const db = new Database(dbPath);

const tables = [
  'sale_items', 'payments', 'invoices', 'sales',
  'purchase_items', 'purchases',
  'medicine_batches', 'stock_movements', 'price_history', 'medicines',
  'customers', 'suppliers', 'expenses', 'prescriptions', 'categories',
  'system_logs',
];

db.pragma('foreign_keys = OFF');
for (const t of tables) {
  db.prepare(`DELETE FROM ${t}`).run();
  db.prepare(`DELETE FROM sqlite_sequence WHERE name = ?`).run(t);
}
db.pragma('foreign_keys = ON');

console.log('Wiped all test data. Users, roles, and settings kept.');
db.close();
