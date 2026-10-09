const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'data', 'jaypea.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

if (fs.existsSync(dbPath)) {
  console.log('Database already exists at', dbPath);
  console.log('Delete data/jaypea.db first if you want to rebuild it from scratch.');
  process.exit(0);
}

const db = new Database(dbPath);
const schema = fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'schema.sqlite.sql'), 'utf8');
db.exec(schema);
console.log('Database created at', dbPath);
db.close();
