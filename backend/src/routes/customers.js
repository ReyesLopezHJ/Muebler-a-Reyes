const { Router } = require('express');
const crypto = require('node:crypto');
const db = require('../db');
const HttpError = require('../lib/http-error');
const { hashPassword } = require('../lib/passwords');

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/', (req, res) => {
  const { full_name, email, phone, password } = req.body ?? {};

  if (typeof full_name !== 'string' || full_name.trim().length < 3) {
    throw new HttpError(400, 'full_name es obligatorio (mínimo 3 caracteres)');
  }
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    throw new HttpError(400, 'email inválido');
  }

  const cleanEmail = email.toLowerCase().trim();
  const exists = db.prepare('SELECT id FROM customers WHERE email = ?').get(cleanEmail);
  if (exists) throw new HttpError(409, 'Ya existe un cliente con ese email');

  const passwordHash =
    typeof password === 'string' && password.length >= 6
      ? hashPassword(password)
      : crypto.randomBytes(32).toString('hex');

  const info = db
    .prepare('INSERT INTO customers (full_name, email, phone, password_hash) VALUES (?, ?, ?, ?)')
    .run(full_name.trim(), cleanEmail, phone ?? null, passwordHash);

  res.status(201).json({
    data: {
      id: Number(info.lastInsertRowid),
      full_name: full_name.trim(),
      email: cleanEmail,
      phone: phone ?? null,
    },
  });
});

module.exports = router;
