const { Router } = require('express');
const crypto = require('node:crypto');
const db = require('../db');
const HttpError = require('../lib/http-error');
const { hashPassword, verifyPassword } = require('../lib/passwords');
const { createToken } = require('../lib/auth-token');
const { verifyGoogleIdToken } = require('../lib/google-token');
const { requireAuth } = require('../middleware/auth');

const router = Router();

const RESET_TOKEN_TTL_MINUTES = 30;

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

router.post('/login', (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new HttpError(400, 'email y password son obligatorios');
  }

  const user = db
    .prepare('SELECT * FROM customers WHERE email = ?')
    .get(email.toLowerCase().trim());

  if (!user || !verifyPassword(password, user.password_hash)) {
    throw new HttpError(401, 'Credenciales incorrectas');
  }

  res.json({
    data: {
      token: createToken(user),
      user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role },
    },
  });
});

router.get('/me', requireAuth, (req, res) => {
  const user = db
    .prepare('SELECT id, full_name, email, phone, role FROM customers WHERE id = ?')
    .get(req.user.sub);

  if (!user) throw new HttpError(401, 'Usuario no encontrado');

  res.json({ data: user });
});

router.post('/google', async (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new HttpError(503, 'Google Sign-In no está configurado');

  const claims = await verifyGoogleIdToken(req.body?.credential, clientId);
  const email = String(claims.email).toLowerCase().trim();

  let user = db.prepare('SELECT * FROM customers WHERE email = ?').get(email);

  if (!user) {
    const info = db
      .prepare(
        'INSERT INTO customers (full_name, email, phone, password_hash, role) VALUES (?, ?, NULL, ?, ?)'
      )
      .run(
        claims.name ?? email.split('@')[0],
        email,
        crypto.randomBytes(32).toString('hex'),
        'cliente'
      );
    user = db.prepare('SELECT * FROM customers WHERE id = ?').get(Number(info.lastInsertRowid));
  }

  res.json({
    data: {
      token: createToken(user),
      user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role },
    },
  });
});

router.post('/password/request', (req, res) => {
  const email =
    typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : '';
  if (!email) throw new HttpError(400, 'email es obligatorio');

  const user = db.prepare('SELECT id, email FROM customers WHERE email = ?').get(email);

  let resetUrl;
  if (user) {
    db.prepare('DELETE FROM password_resets WHERE customer_id = ? AND used_at IS NULL').run(user.id);

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000)
      .toISOString()
      .replace('T', ' ')
      .slice(0, 19);

    db.prepare(
      'INSERT INTO password_resets (customer_id, token_hash, expires_at) VALUES (?, ?, ?)'
    ).run(user.id, hashToken(token), expiresAt);

    resetUrl = `${process.env.APP_URL || 'http://localhost:4200'}/?reset=${token}`;

    // Aún no hay servicio de correo configurado: en desarrollo se imprime el enlace.
    console.log(`[recuperación] Enlace para ${user.email}: ${resetUrl}`);
  }

  // Respuesta genérica: no revela si el email está registrado o no.
  const data = {
    message:
      'Si el email está registrado, recibirás un enlace para restablecer tu contraseña.',
  };
  if (resetUrl && process.env.NODE_ENV !== 'production') {
    data.reset_url = resetUrl; // solo en desarrollo, mientras no hay correo
  }

  res.json({ data });
});

// POST /api/auth/password/reset → cambia la contraseña con el token
// Body: { token, password }
router.post('/password/reset', (req, res) => {
  const { token, password } = req.body ?? {};

  if (typeof token !== 'string' || !token) {
    throw new HttpError(400, 'token es obligatorio');
  }
  if (typeof password !== 'string' || password.length < 6) {
    throw new HttpError(400, 'La contraseña debe tener al menos 6 caracteres');
  }

  const reset = db
    .prepare(
      `SELECT * FROM password_resets
        WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now')`
    )
    .get(hashToken(token));

  if (!reset) throw new HttpError(400, 'El enlace de recuperación es inválido o expiró');

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('UPDATE customers SET password_hash = ? WHERE id = ?').run(
      hashPassword(password),
      reset.customer_id
    );
    db.prepare("UPDATE password_resets SET used_at = datetime('now') WHERE id = ?").run(
      reset.id
    );
    db.prepare('DELETE FROM password_resets WHERE customer_id = ? AND id != ?').run(
      reset.customer_id,
      reset.id
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({ data: { message: 'Contraseña actualizada. Ya puedes iniciar sesión.' } });
});

module.exports = router;
