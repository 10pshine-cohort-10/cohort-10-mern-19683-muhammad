// Run with: npm run check
// Tells you in plain language why the backend cannot log anyone in.
const fs = require('fs');
const path = require('path');

const REQUIRED = {
  users: ['id', 'name', 'email', 'password_hash', 'created_at'],
  notes: ['id', 'user_id', 'title', 'content', 'created_at', 'updated_at'],
};

// Takes any object with query(sql, params) so it can be tested without MySQL.
async function diagnose(conn, dbName) {
  const problems = [];
  const [tables] = await conn.query('SELECT table_name AS name FROM information_schema.tables WHERE table_schema = ?', [dbName]);
  const have = tables.map((t) => String(t.name || t.TABLE_NAME).toLowerCase());
  for (const [table, columns] of Object.entries(REQUIRED)) {
    if (!have.includes(table)) {
      problems.push(`Table "${table}" is missing. Run backend/schema.sql in MySQL Workbench.`);
      continue;
    }
    const [cols] = await conn.query('SELECT column_name AS name FROM information_schema.columns WHERE table_schema = ? AND table_name = ?', [dbName, table]);
    const names = cols.map((c) => String(c.name || c.COLUMN_NAME).toLowerCase());
    const missing = columns.filter((c) => !names.includes(c));
    if (missing.length) problems.push(`Table "${table}" has no column: ${missing.join(', ')}. Compare it with backend/schema.sql (for example, rename pass_hash to password_hash).`);
  }
  // Login relies on MySQL to keep one account per email, so a unique index on email alone is required.
  if (have.includes('users')) {
    const [unique] = await conn.query(
      'SELECT index_name AS name FROM information_schema.statistics WHERE table_schema = ? AND table_name = ? AND non_unique = 0 GROUP BY index_name HAVING COUNT(*) = 1 AND MIN(column_name) = ?',
      [dbName, 'users', 'email']
    );
    if (!unique.length) problems.push('Table "users" has no UNIQUE index on email, so two accounts could share one email. Run: ALTER TABLE users ADD UNIQUE (email);');
  }
  return problems;
}

function explain(err) {
  if (err.code === 'ECONNREFUSED') return 'MySQL is not running on that host and port. Start the MySQL80 service (Win+R, services.msc) and check DB_HOST and DB_PORT in .env.';
  if (err.code === 'ER_ACCESS_DENIED_ERROR') return 'MySQL rejected the user or password. Put your MySQL root password in DB_PASSWORD in backend/.env.';
  if (err.code === 'ER_BAD_DB_ERROR') return 'The database does not exist. Run backend/schema.sql in MySQL Workbench to create it.';
  return err.message;
}

async function main() {
  const envFile = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envFile)) {
    console.log('FAIL  backend/.env does not exist. Copy .env.example to .env and fill in DB_PASSWORD and JWT_SECRET.');
    process.exit(1);
  }
  const config = require('../src/config');
  const mysql = require('mysql2/promise');
  let conn;
  try {
    conn = await mysql.createConnection(config.db);
  } catch (err) {
    console.log(`FAIL  Cannot connect to MySQL: ${explain(err)}`);
    process.exit(1);
  }
  console.log(`OK    Connected to MySQL database "${config.db.database}" as ${config.db.user}.`);
  const problems = await diagnose(conn, config.db.database);
  await conn.end();
  if (problems.length) {
    problems.forEach((p) => console.log(`FAIL  ${p}`));
    process.exit(1);
  }
  console.log('OK    Tables and columns look right. Start the API with: npm run dev');
}

if (require.main === module) main().catch((err) => { console.log(`FAIL  ${err.message}`); process.exit(1); });

module.exports = { diagnose, explain };
