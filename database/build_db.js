
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

const BASE_DIR = __dirname;
const DB_PATH = path.join(BASE_DIR, 'muebleria.db');

fs.rmSync(DB_PATH, { force: true });

const db = new DatabaseSync(DB_PATH);
try {
  db.exec(fs.readFileSync(path.join(BASE_DIR, 'schema.sql'), 'utf8'));
  db.exec(fs.readFileSync(path.join(BASE_DIR, 'seed.sql'), 'utf8'));

  const problemas = db.prepare('PRAGMA foreign_key_check').all();
  if (problemas.length > 0) {
    throw new Error('Llaves foráneas inválidas: ' + JSON.stringify(problemas));
  }
} finally {
  db.close();
}

console.log('Base de datos creada: ' + DB_PATH);
