const HttpError = require('../lib/http-error');
const { verifyToken } = require('../lib/auth-token');

function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'Inicia sesión para continuar');
  }

  const payload = verifyToken(token);
  if (!payload) {
    throw new HttpError(401, 'Sesión inválida o expirada');
  }

  req.user = payload;
  next();
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    throw new HttpError(403, 'Se requieren permisos de administrador');
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
