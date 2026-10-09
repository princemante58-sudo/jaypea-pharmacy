const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.join(__dirname, '..', 'data', 'jaypea.db'));

const roleId = db.prepare("SELECT id FROM roles WHERE name = 'WORKER'").get().id;
const hash = process.argv[2];
const result = db.prepare(
  `INSERT INTO users (username, email, password_hash, role_id, is_active) VALUES (?, ?, ?, ?, 1)`
).run('ama', 'ama@pharmacy.local', hash, roleId);

db.prepare(
  `INSERT INTO employees (user_id, first_name, last_name, position, status) VALUES (?, ?, ?, ?, 'ACTIVE')`
).run(result.lastInsertRowid, 'Ama', 'Worker', 'Sales Assistant', 'ACTIVE');

console.log('Worker account created: ama');
