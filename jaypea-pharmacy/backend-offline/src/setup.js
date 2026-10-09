const Database = require('better-sqlite3');
const bcrypt = require('bcrypt');
const fs = require('fs');
const path = require('path');

const baseDir = process.pkg
  ? path.dirname(process.execPath)
  : path.join(__dirname, '..');
const dbPath = path.join(baseDir, 'data', 'jaypea.db');

async function runSetup({ pharmacyName, bossUsername, bossPassword }) {
  if (fs.existsSync(dbPath)) {
    throw new Error('A database already exists. Setup has already run.');
  }

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  const schema = fs.readFileSync(path.join(__dirname, '..', 'database', 'schema.sqlite.sql'), 'utf8');
  db.exec(schema);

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
    `INSERT INTO pharmacy_settings (pharmacy_name, phone, email, address) VALUES (?, '', '', '')`
  ).run(pharmacyName);

  const passwordHash = await bcrypt.hash(bossPassword, 12);
  const userResult = db.prepare(
    `INSERT INTO users (username, email, password_hash, role_id, is_active) VALUES (?, '', ?, ?, 1)`
  ).run(bossUsername, passwordHash, bossRoleId);

  db.prepare(
    `INSERT INTO employees (user_id, first_name, last_name, position, status) VALUES (?, ?, ?, 'Owner', 'ACTIVE')`
  ).run(userResult.lastInsertRowid, pharmacyName, 'Owner');

  db.close();
}

function isSetupComplete() {
  return fs.existsSync(dbPath);
}

module.exports = { runSetup, isSetupComplete, dbPath };
