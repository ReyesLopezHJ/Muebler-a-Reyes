const crypto = require('node:crypto');

const SECRET = process.env.AUTH_SECRET || 'dev-secret-cambiar-en-produccion';
const EXPIRES_IN_SECONDS = 60 * 60 * 8;

const toBase64Url = (text) => Buffer.from(text).toString('base64url');

const sign = (body) => crypto.createHmac('sha256', SECRET).update(body).digest('base64url');

function createToken(user) {
  const payload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + EXPIRES_IN_SECONDS,
  };
  const body = toBase64Url(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}

/** Devuelve el payload si el token es válido y no expiró; null si no. */
function verifyToken(token) {
  if (typeof token !== 'string') return null;

  const [body, signature] = token.split('.');
  if (!body || !signature) return null;

  const expected = sign(body);
  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !crypto.timingSafeEqual(given, wanted)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

module.exports = { createToken, verifyToken };
