const { Router } = require('express');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const db = require('../db');
const HttpError = require('../lib/http-error');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = Router();

router.use(requireAuth, requireAdmin);

const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const PRODUCT_FIELDS = `p.id, p.sku, p.name, p.slug, p.description, p.category_id,
  c.name AS category_name, p.price, p.compare_at_price, p.stock, p.material, p.color,
  p.is_active, p.created_at, p.updated_at`;

function getProduct(id) {
  return db
    .prepare(
      `SELECT ${PRODUCT_FIELDS}
         FROM products p
         JOIN categories c ON c.id = p.category_id
        WHERE p.id = ?`
    )
    .get(id);
}

function getProductImages(productId) {
  return db
    .prepare(
      `SELECT id, product_id, url, alt_text, position, is_main
         FROM product_images
        WHERE product_id = ?
        ORDER BY is_main DESC, position, id`
    )
    .all(productId);
}

function getProductVariants(productId) {
  return db
    .prepare(
      `SELECT id, product_id, name, color, price, stock, is_active, sort_order
         FROM product_variants
        WHERE product_id = ?
        ORDER BY sort_order, id`
    )
    .all(productId);
}

function slugify(text) {
  return (
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'producto'
  );
}

function uniqueSlug(base) {
  let slug = base;
  let n = 1;
  while (db.prepare('SELECT 1 FROM products WHERE slug = ?').get(slug)) {
    n += 1;
    slug = `${base}-${n}`;
  }
  return slug;
}

// GET /api/admin/products → todos los productos, incluidos los dados de baja
router.get('/', (req, res) => {
  const rows = db
    .prepare(
      `SELECT ${PRODUCT_FIELDS}
         FROM products p
         JOIN categories c ON c.id = p.category_id
        ORDER BY p.is_active DESC, p.id DESC`
    )
    .all();

  const images = db
    .prepare(
      `SELECT id, product_id, url, alt_text, position, is_main
         FROM product_images
        ORDER BY is_main DESC, position, id`
    )
    .all();

  const byProduct = new Map();
  for (const image of images) {
    if (!byProduct.has(image.product_id)) byProduct.set(image.product_id, []);
    byProduct.get(image.product_id).push(image);
  }

  const variants = db
    .prepare(
      `SELECT id, product_id, name, color, price, stock, is_active, sort_order
         FROM product_variants
        ORDER BY sort_order, id`
    )
    .all();

  const variantsByProduct = new Map();
  for (const variant of variants) {
    if (!variantsByProduct.has(variant.product_id)) variantsByProduct.set(variant.product_id, []);
    variantsByProduct.get(variant.product_id).push(variant);
  }

  res.json({
    data: rows.map((row) => ({
      ...row,
      images: byProduct.get(row.id) ?? [],
      variants: variantsByProduct.get(row.id) ?? [],
    })),
  });
});

// POST /api/admin/products → crear producto
// Body: { name, category_id, price, stock?, material?, color?, description?, compare_at_price? }
router.post('/', (req, res) => {
  const { name, category_id, price, stock = 0, material, color, description, compare_at_price } =
    req.body ?? {};

  if (typeof name !== 'string' || name.trim().length < 2) {
    throw new HttpError(400, 'name es obligatorio (mínimo 2 caracteres)');
  }
  const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(Number(category_id));
  if (!category) throw new HttpError(400, 'category_id inválido');

  const priceNum = Number(price);
  if (!Number.isFinite(priceNum) || priceNum < 0) {
    throw new HttpError(400, 'price debe ser un número mayor o igual a 0');
  }

  const stockNum = Number(stock);
  if (!Number.isInteger(stockNum) || stockNum < 0) {
    throw new HttpError(400, 'stock debe ser un entero mayor o igual a 0');
  }

  const slug = uniqueSlug(slugify(name.trim()));
  const sku = `MUE-${Date.now().toString(36).toUpperCase()}`;

  const info = db
    .prepare(
      `INSERT INTO products
         (sku, name, slug, description, category_id, price, compare_at_price, stock, material, color)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      sku,
      name.trim(),
      slug,
      description ?? null,
      category.id,
      priceNum,
      compare_at_price ?? null,
      stockNum,
      material ?? null,
      color ?? null
    );

  res.status(201).json({ data: getProduct(Number(info.lastInsertRowid)) });
});

// PATCH /api/admin/products/:id → actualizar stock, precio, estado, etc.
router.patch('/:id', (req, res) => {
  const id = Number(req.params.id);
  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(id);
  if (!product) throw new HttpError(404, 'Producto no encontrado');

  const allowed = [
    'price',
    'compare_at_price',
    'stock',
    'material',
    'color',
    'description',
    'is_active',
    'category_id',
  ];
  const updates = [];
  const params = [];

  for (const field of allowed) {
    if (req.body?.[field] === undefined) continue;
    let value = req.body[field];

    if (field === 'stock') {
      value = Number(value);
      if (!Number.isInteger(value) || value < 0) {
        throw new HttpError(400, 'stock debe ser un entero mayor o igual a 0');
      }
    } else if (field === 'price' || field === 'compare_at_price') {
      if (value === null && field === 'compare_at_price') {
        // permitido: quitar el precio anterior
      } else {
        value = Number(value);
        if (!Number.isFinite(value) || value < 0) {
          throw new HttpError(400, `${field} debe ser un número mayor o igual a 0`);
        }
      }
    } else if (field === 'is_active') {
      value = value ? 1 : 0;
    } else if (field === 'category_id') {
      const cat = db.prepare('SELECT id FROM categories WHERE id = ?').get(Number(value));
      if (!cat) throw new HttpError(400, 'category_id inválido');
      value = cat.id;
    }

    updates.push(`${field} = ?`);
    params.push(value);
  }

  if (updates.length === 0) throw new HttpError(400, 'Nada que actualizar');

  db.prepare(`UPDATE products SET ${updates.join(', ')} WHERE id = ?`).run(...params, id);
  res.json({ data: getProduct(id) });
});

// DELETE /api/admin/products/:id → baja lógica (conserva el historial de pedidos)
router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(id);
  if (!product) throw new HttpError(404, 'Producto no encontrado');

  db.prepare('UPDATE products SET is_active = 0 WHERE id = ?').run(id);
  res.json({ data: getProduct(id) });
});

// POST /api/admin/products/:id/images → subir una foto
// Body: { data: "data:image/jpeg;base64,...", alt_text? }
router.post('/:id/images', (req, res) => {
  const productId = Number(req.params.id);
  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!product) throw new HttpError(404, 'Producto no encontrado');

  const { data, alt_text } = req.body ?? {};
  if (typeof data !== 'string') {
    throw new HttpError(400, 'data es obligatorio (imagen en base64)');
  }

  const match = /^data:(image\/[a-z+]+);base64,(.+)$/.exec(data);
  if (!match) throw new HttpError(400, 'Formato inválido: usa data:image/...;base64,...');

  const [, mime, base64] = match;
  const extension = ALLOWED_IMAGE_TYPES[mime];
  if (!extension) throw new HttpError(400, 'Solo se permiten imágenes JPEG, PNG o WebP');

  const buffer = Buffer.from(base64, 'base64');
  if (buffer.length === 0) throw new HttpError(400, 'La imagen está vacía');
  if (buffer.length > MAX_IMAGE_BYTES) throw new HttpError(413, 'La imagen supera 4 MB');

  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const fileName = `producto-${productId}-${Date.now().toString(36)}-${crypto
    .randomBytes(4)
    .toString('hex')}.${extension}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, fileName), buffer);

  const count = db
    .prepare('SELECT COUNT(*) AS n FROM product_images WHERE product_id = ?')
    .get(productId).n;
  const isFirst = count === 0;

  db.prepare(
    `INSERT INTO product_images (product_id, url, alt_text, position, is_main)
     VALUES (?, ?, ?, ?, ?)`
  ).run(productId, `/uploads/${fileName}`, alt_text ?? null, count, isFirst ? 1 : 0);

  res.status(201).json({ data: getProductImages(productId) });
});

// PATCH /api/admin/products/:id/images/:imageId → marcar principal o editar texto alternativo
router.patch('/:id/images/:imageId', (req, res) => {
  const productId = Number(req.params.id);
  const imageId = Number(req.params.imageId);

  const image = db
    .prepare('SELECT * FROM product_images WHERE id = ? AND product_id = ?')
    .get(imageId, productId);
  if (!image) throw new HttpError(404, 'Imagen no encontrada');

  const { is_main, alt_text } = req.body ?? {};

  if (is_main !== undefined) {
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('UPDATE product_images SET is_main = 0 WHERE product_id = ?').run(productId);
      db.prepare('UPDATE product_images SET is_main = ? WHERE id = ?').run(is_main ? 1 : 0, imageId);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  if (alt_text !== undefined) {
    db.prepare('UPDATE product_images SET alt_text = ? WHERE id = ?').run(
      String(alt_text),
      imageId
    );
  }

  res.json({ data: getProductImages(productId) });
});

// DELETE /api/admin/products/:id/images/:imageId → eliminar una foto
router.delete('/:id/images/:imageId', (req, res) => {
  const productId = Number(req.params.id);
  const imageId = Number(req.params.imageId);

  const image = db
    .prepare('SELECT * FROM product_images WHERE id = ? AND product_id = ?')
    .get(imageId, productId);
  if (!image) throw new HttpError(404, 'Imagen no encontrada');

  db.prepare('DELETE FROM product_images WHERE id = ?').run(imageId);

  // Si era la principal, se promueve la siguiente
  if (image.is_main) {
    const next = db
      .prepare('SELECT id FROM product_images WHERE product_id = ? ORDER BY position, id LIMIT 1')
      .get(productId);
    if (next) db.prepare('UPDATE product_images SET is_main = 1 WHERE id = ?').run(next.id);
  }

  // Borra el archivo solo si pertenece a /uploads (las rutas del seed son de ejemplo)
  if (typeof image.url === 'string' && image.url.startsWith('/uploads/')) {
    fs.rmSync(path.join(UPLOADS_DIR, path.basename(image.url)), { force: true });
  }

  res.json({ data: getProductImages(productId) });
});

// ---------- Variantes (colores / modelos) ----------

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function validateVariantFields(body, { partial = false } = {}) {
  const values = {};

  if (body.name !== undefined || !partial) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 2) throw new HttpError(400, 'name de la variante es obligatorio');
    values.name = name;
  }

  if (body.color !== undefined) {
    if (body.color !== null && !HEX_COLOR_RE.test(String(body.color))) {
      throw new HttpError(400, 'color debe ser un hex tipo #A1B2C3');
    }
    values.color = body.color;
  }

  if (body.price !== undefined) {
    if (body.price !== null) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 0) {
        throw new HttpError(400, 'price debe ser un número mayor o igual a 0 (o null)');
      }
      values.price = price;
    } else {
      values.price = null;
    }
  }

  if (body.stock !== undefined) {
    const stock = Number(body.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      throw new HttpError(400, 'stock debe ser un entero mayor o igual a 0');
    }
    values.stock = stock;
  }

  if (body.is_active !== undefined) values.is_active = body.is_active ? 1 : 0;

  if (body.sort_order !== undefined) {
    const order = Number(body.sort_order);
    if (!Number.isInteger(order)) throw new HttpError(400, 'sort_order debe ser entero');
    values.sort_order = order;
  }

  return values;
}

// POST /api/admin/products/:id/variants → agregar color/modelo
router.post('/:id/variants', (req, res) => {
  const productId = Number(req.params.id);
  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!product) throw new HttpError(404, 'Producto no encontrado');

  const { name, color = null, price = null, stock = 0, sort_order } = validateVariantFields(
    req.body ?? {}
  );
  const order =
    sort_order ??
    db.prepare('SELECT COUNT(*) AS n FROM product_variants WHERE product_id = ?').get(productId).n;

  db.prepare(
    `INSERT INTO product_variants (product_id, name, color, price, stock, sort_order)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(productId, name, color, price, stock, order);

  res.status(201).json({ data: getProductVariants(productId) });
});

// PATCH /api/admin/products/:id/variants/:variantId
router.patch('/:id/variants/:variantId', (req, res) => {
  const productId = Number(req.params.id);
  const variantId = Number(req.params.variantId);

  const variant = db
    .prepare('SELECT id FROM product_variants WHERE id = ? AND product_id = ?')
    .get(variantId, productId);
  if (!variant) throw new HttpError(404, 'Variante no encontrada');

  const values = validateVariantFields(req.body ?? {}, { partial: true });
  const fields = Object.keys(values);
  if (fields.length === 0) throw new HttpError(400, 'Nada que actualizar');

  db.prepare(`UPDATE product_variants SET ${fields.map((f) => `${f} = ?`).join(', ')} WHERE id = ?`).run(
    ...fields.map((f) => values[f]),
    variantId
  );

  res.json({ data: getProductVariants(productId) });
});

router.delete('/:id/variants/:variantId', (req, res) => {
  const productId = Number(req.params.id);
  const variantId = Number(req.params.variantId);

  const info = db
    .prepare('DELETE FROM product_variants WHERE id = ? AND product_id = ?')
    .run(variantId, productId);
  if (Number(info.changes) !== 1) throw new HttpError(404, 'Variante no encontrada');

  res.json({ data: getProductVariants(productId) });
});

module.exports = router;
