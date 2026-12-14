const crypto = require('node:crypto');
const HttpError = require('./http-error');

const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const CACHE_TTL_MS = 60 * 60 * 1000;

let certsCache = { expiresAt: 0, keys: new Map() };

async function getGoogleKeys() {
  if (Date.now() < certsCache.expiresAt && certsCache.keys.size > 0) {
    return certsCache.keys;
  }

  const res = await fetch(CERTS_URL);
  if (!res.ok) throw new Error(`No se pudieron obtener las llaves de Google (${res.status})`);

  const body = await res.json();
  const keys = new Map();
  for (const jwk of body.keys ?? []) keys.set(jwk.kid, jwk);

  certsCache = { keys, expiresAt: Date.now() + CACHE_TTL_MS };
  return keys;
}

const decodeSegment = (segment) => JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));

/**
 * Verifica un ID token de Google (RS256 con las llaves públicas de Google)
 * y devuelve sus claims. Rechaza tokens inválidos, expirados o de otra app.
 */
async function verifyGoogleIdToken(credential, clientId) {
  if (typeof credential !== 'string' || !credential) {
    throw new HttpError(400, 'credential es obligatorio');
  }

  const parts = credential.split('.');
  if (parts.length !== 3) throw new HttpError(401, 'Token de Google inválido');

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeSegment(headerB64);
  const payload = decodeSegment(payloadB64);

  if (header.alg !== 'RS256') throw new HttpError(401, 'Token de Google inválido');

  const keys = await getGoogleKeys();
  const jwk = keys.get(header.kid);
  if (!jwk) throw new HttpError(401, 'Token de Google inválido');

  const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const valid = crypto.verify(
    'RSA-SHA256',
    Buffer.from(`${headerB64}.${payloadB64}`),
    publicKey,
    Buffer.from(signatureB64, 'base64url'),
  );
  if (!valid) throw new HttpError(401, 'Token de Google inválido');

  const now = Math.floor(Date.now() / 1000);
  if (!ISSUERS.includes(payload.iss)) throw new HttpError(401, 'Token de Google inválido');
  if (payload.aud !== clientId) throw new HttpError(401, 'El token no es para esta aplicación');
  if (typeof payload.exp !== 'number' || payload.exp < now) {
    throw new HttpError(401, 'Token de Google expirado');
  }
  if (payload.email_verified !== true && payload.email_verified !== 'true') {
    throw new HttpError(401, 'La cuenta de Google no tiene el email verificado');
  }

  return payload;
}

module.exports = { verifyGoogleIdToken };
