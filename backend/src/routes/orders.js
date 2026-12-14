const { Router } = require('express');
const crypto = require('node:crypto');
const db = require('../db');
const HttpError = require('../lib/http-error');

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const round2 = (n) => Math.round(n * 100) / 100;

function getOrderDetail(id) {
  const order = db
    .prepare(
      `SELECT o.*, cu.full_name AS customer_name, cu.email AS customer_email
         FROM orders o
         JOIN customers cu ON cu.id = o.customer_id
        WHERE o.id = ?`
    )
    .get(id);

  if (!order) return null;

  const items = db
    .prepare(
      `SELECT oi.id, oi.product_id, p.name AS product_name, p.sku,
              oi.quantity, oi.unit_price,
              ROUND(oi.quantity * oi.unit_price, 2) AS line_total
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
        WHERE oi.order_id = ?`
    )
    .all(id);

  const shippingAddress = order.shipping_address_id
    ? db.prepare('SELECT * FROM addresses WHERE id = ?').get(order.shipping_address_id)
    : null;

  return { ...order, items, shipping_address: shippingAddress };
}

function resolveCustomer(body) {
  if (body.customer_id !== undefined) {
    const customer = db
      .prepare('SELECT * FROM customers WHERE id = ?')
      .get(Number(body.customer_id));
    if (!customer) throw new HttpError(404, 'Cliente no encontrado');
    return customer;
  }

  const data = body.customer ?? {};
  const fullName = typeof data.full_name === 'string' ? data.full_name.trim() : '';
  const email = typeof data.email === 'string' ? data.email.toLowerCase().trim() : '';

  if (fullName.length < 3) {
    throw new HttpError(400, 'customer.full_name es obligatorio (o envía customer_id)');
  }
  if (!EMAIL_RE.test(email)) {
    throw new HttpError(400, 'customer.email inválido');
  }

  const existing = db.prepare('SELECT * FROM customers WHERE email = ?').get(email);
  if (existing) return existing;

  const info = db
    .prepare('INSERT INTO customers (full_name, email, phone, password_hash) VALUES (?, ?, ?, ?)')
    .run(fullName, email, data.phone ?? null, crypto.randomBytes(32).toString('hex'));

  return db.prepare('SELECT * FROM customers WHERE id = ?').get(Number(info.lastInsertRowid));
}

router.post('/', (req, res) => {
  const body = req.body ?? {};
  const items = body.items;

  if (!Array.isArray(items) || items.length === 0) {
    throw new HttpError(400, 'items es obligatorio y no puede estar vacío');
  }

  const shippingCost = body.shipping_cost === undefined ? 0 : Number(body.shipping_cost);
  if (!Number.isFinite(shippingCost) || shippingCost < 0) {
    throw new HttpError(400, 'shipping_cost debe ser un número mayor o igual a 0');
  }

  let orderId;
  db.exec('BEGIN IMMEDIATE');
  try {
    const customer = resolveCustomer(body);

    let addressId = null;
    if (body.shipping_address_id !== undefined) {
      const address = db
        .prepare('SELECT id FROM addresses WHERE id = ? AND customer_id = ?')
        .get(Number(body.shipping_address_id), customer.id);
      if (!address) throw new HttpError(404, 'Dirección no encontrada para este cliente');
      addressId = address.id;
    } else if (body.shipping_address && typeof body.shipping_address === 'object') {
      const address = body.shipping_address;
      const street = typeof address.street === 'string' ? address.street.trim() : '';
      const city = typeof address.city === 'string' ? address.city.trim() : '';

      if (street.length < 3 || city.length < 2) {
        throw new HttpError(400, 'shipping_address requiere street y city');
      }

      const info = db
        .prepare(
          `INSERT INTO addresses
             (customer_id, label, street, neighborhood, city, state, postal_code)
           VALUES (?, 'Envío', ?, ?, ?, ?, ?)`
        )
        .run(
          customer.id,
          street,
          address.neighborhood ?? null,
          city,
          address.state ?? '',
          address.postal_code ?? ''
        );
      addressId = Number(info.lastInsertRowid);
    }

    const productStmt = db.prepare(
      'SELECT id, name, price, stock FROM products WHERE id = ? AND is_active = 1'
    );
    const lines = [];
    const seen = new Set();
    let subtotal = 0;

    for (const item of items) {
      const productId = Number(item?.product_id);
      const quantity = Number(item?.quantity);

      if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity <= 0) {
        throw new HttpError(400, 'Cada item necesita product_id entero y quantity entero mayor a 0');
      }
      if (seen.has(productId)) {
        throw new HttpError(400, `Producto repetido en items: ${productId}`);
      }
      seen.add(productId);

      const product = productStmt.get(productId);
      if (!product) throw new HttpError(404, `Producto no encontrado: ${productId}`);
      if (product.stock < quantity) {
        throw new HttpError(
          409,
          `Stock insuficiente de "${product.name}" (disponible: ${product.stock})`
        );
      }

      lines.push({ productId, quantity, unitPrice: product.price });
      subtotal += product.price * quantity;
    }

    subtotal = round2(subtotal);
    const total = round2(subtotal + shippingCost);

    const orderInfo = db
      .prepare(
        `INSERT INTO orders (customer_id, status, shipping_address_id, subtotal, shipping_cost, total, notes)
         VALUES (?, 'pendiente', ?, ?, ?, ?, ?)`
      )
      .run(customer.id, addressId, subtotal, shippingCost, total, body.notes ?? null);
    orderId = Number(orderInfo.lastInsertRowid);

    const insertItem = db.prepare(
      'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)'
    );
    const discountStock = db.prepare(
      'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?'
    );

    for (const line of lines) {
      insertItem.run(orderId, line.productId, line.quantity, line.unitPrice);
      const updated = discountStock.run(line.quantity, line.productId, line.quantity);
      if (Number(updated.changes) !== 1) {
        throw new HttpError(409, 'Stock insuficiente (cambió durante la compra)');
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.status(201).json({ data: getOrderDetail(orderId) });
});

// GET /api/orders/:id → detalle de un pedido
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'ID inválido');

  const order = getOrderDetail(id);
  if (!order) throw new HttpError(404, 'Pedido no encontrado');

  res.json({ data: order });
});

module.exports = router;
