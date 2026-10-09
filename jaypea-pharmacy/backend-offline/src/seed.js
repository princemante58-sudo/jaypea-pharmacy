const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'data', 'jaypea.db');
const db = new Database(dbPath);

const insertRole = db.prepare('INSERT INTO roles (name, description) VALUES (?, ?)');
insertRole.run('BOSS', 'Full management access');
insertRole.run('WORKER', 'Daily pharmacy operations');

const insertPermission = db.prepare('INSERT INTO permissions (code, description) VALUES (?, ?)');
const permissions = [
  ['VIEW_PROFIT', 'View profit reports'],
  ['MANAGE_WORKERS', 'Create/disable worker accounts'],
  ['EDIT_PRICE', 'Change medicine prices'],
  ['VIEW_AUDIT_LOGS', 'View audit logs'],
  ['MANAGE_SETTINGS', 'Manage pharmacy settings'],
];
for (const [code, description] of permissions) insertPermission.run(code, description);

const bossRoleId = db.prepare("SELECT id FROM roles WHERE name = 'BOSS'").get().id;
const allPermissionIds = db.prepare('SELECT id FROM permissions').all();
const linkPermission = db.prepare('INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)');
for (const p of allPermissionIds) linkPermission.run(bossRoleId, p.id);

db.prepare(
  `INSERT INTO pharmacy_settings (pharmacy_name, phone, email, address) VALUES (?, ?, ?, ?)`
).run('Pharmacy', '', '', '');

const passwordHash = process.argv[2];
if (!passwordHash) {
  console.log('Usage: node src/seed.js "<bcrypt-hash>"');
  process.exit(1);
}

const insertUser = db.prepare(
  `INSERT INTO users (username, email, password_hash, role_id, is_active) VALUES (?, ?, ?, ?, 1)`
);
const result = insertUser.run('boss', 'boss@pharmacy.local', passwordHash, bossRoleId);

db.prepare(
  `INSERT INTO employees (user_id, first_name, last_name, position, status) VALUES (?, ?, ?, ?, 'ACTIVE')`
).run(result.lastInsertRowid, 'Pharmacy', 'Owner', 'Owner');

console.log('Seed complete. Boss account created.');
db.close();
