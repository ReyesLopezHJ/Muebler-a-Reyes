const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DB_PATH =
  process.env.DB_PATH || path.resolve(__dirname, '../../database/muebleria.db');

const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');

module.exports = db;
