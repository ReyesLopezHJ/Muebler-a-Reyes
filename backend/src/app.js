const path = require('node:path');
const express = require('express');
const cors = require('cors');

const HttpError = require('./lib/http-error');
const categoriesRouter = require('./routes/categories');
const productsRouter = require('./routes/products');
const customersRouter = require('./routes/customers');
const ordersRouter = require('./routes/orders');
const themeRouter = require('./routes/theme');
const authRouter = require('./routes/auth');
const adminProductsRouter = require('./routes/admin-products');

const app = express();

app.use(cors());
app.use(express.json({ limit: '8mb' }));

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/categories', categoriesRouter);
app.use('/api/products', productsRouter);
app.use('/api/customers', customersRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/theme', themeRouter);
app.use('/api/auth', authRouter);
app.use('/api/admin/products', adminProductsRouter);

app.use((req, res) => {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
});

// Manejador central de errores
app.use((err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON inválido en el cuerpo de la petición' });
  }
  if (typeof err.message === 'string' && err.message.includes('constraint failed')) {
    return res.status(409).json({ error: 'Conflicto con datos existentes' });
  }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

module.exports = app;
