const db = require('../db');

const SORTS = {
  newest: 'updated_at DESC',
  oldest: 'updated_at ASC',
  title: 'title ASC',
};
const COLUMNS = 'id, title, content, created_at, updated_at';

async function findAllByUser(userId, { search, sort } = {}) {
  const params = [userId];
  let sql = `SELECT ${COLUMNS} FROM notes WHERE user_id = ?`;
  if (search) {
    sql += ' AND (title LIKE ? OR content LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  sql += ` ORDER BY ${SORTS[sort] || SORTS.newest}`;
  const [rows] = await db.query(sql, params);
  return rows;
}

async function findById(id, userId) {
  const [rows] = await db.query(`SELECT ${COLUMNS} FROM notes WHERE id = ? AND user_id = ?`, [id, userId]);
  return rows[0] || null;
}

async function create(userId, { title, content }) {
  const [result] = await db.query('INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)', [userId, title, content]);
  return result.insertId;
}

async function update(id, userId, { title, content }) {
  const [result] = await db.query('UPDATE notes SET title = ?, content = ? WHERE id = ? AND user_id = ?', [title, content, id, userId]);
  return result.affectedRows > 0;
}

async function remove(id, userId) {
  const [result] = await db.query('DELETE FROM notes WHERE id = ? AND user_id = ?', [id, userId]);
  return result.affectedRows > 0;
}

async function createMany(userId, notes) {
  if (!notes.length) return 0;
  const [result] = await db.query('INSERT INTO notes (user_id, title, content) VALUES ?', [notes.map((n) => [userId, n.title, n.content])]);
  return result.affectedRows;
}

module.exports = { findAllByUser, findById, create, update, remove, createMany };
