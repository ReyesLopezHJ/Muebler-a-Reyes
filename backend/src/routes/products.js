const { Router } = require('express');
const db = require('../db');
const HttpError = require('../lib/http-error');

const router = Router();

const SORTS = {
  newest: 'p.id DESC',
  price_asc: 'p.price ASC',
  price_desc: 'p.price DESC',
  name: 'p.name COLLATE NOCASE ASC',
};

function toPositiveInt(value, fallback, name) {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new HttpError(400, `${name} debe ser un entero mayor o igual a 1`);
  }
  return n;
}

function toNonNegativeNumber(value, name) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) {
    throw new HttpError(400, `${name} debe ser un número mayor o igual a 0`);
  }
  return n;
}

// GET /api/products
// Filtros: ?q=sofá&category=salas&min_price=1000&max_price=9000&in_stock=1&sort=price_asc&page=1&limit=12
router.get('/', (req, res) => {
  const { q, category, min_price, max_price, in_stock, sort = 'newest' } = req.query;

  if (!SORTS[sort]) {
    throw new HttpError(400, `sort inválido. Opciones: ${Object.keys(SORTS).join(', ')}`);
  }

  const page = toPositiveInt(req.query.page, 1, 'page');
  const limit = Math.min(toPositiveInt(req.query.limit, 12, 'limit'), 50);

  const where = ['p.is_active = 1'];
  const params = [];
  let cte = '';

  // Filtro por categoría (por id o slug), incluyendo subcategorías
  if (category !== undefined) {
    const isId = /^\d+$/.test(category);
    const cat = isId
      ? db.prepare('SELECT id FROM categories WHERE id = ?').get(Number(category))
      : db.prepare('SELECT id FROM categories WHERE slug = ?').get(category);

    if (!cat) throw new HttpError(404, `Categoría no encontrada: ${category}`);

    cte = `WITH RECURSIVE cat_tree(id) AS (
             SELECT id FROM categories WHERE id = ?
             UNION ALL
             SELECT c.id FROM categories c JOIN cat_tree t ON c.parent_id = t.id
           )`;
    params.push(cat.id);
    where.push('p.category_id IN (SELECT id FROM cat_tree)');
  }

  // Búsqueda por nombre o descripción
  if (q) {
    where.push('(p.name LIKE ? OR p.description LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }

  if (min_price !== undefined) {
    where.push('p.price >= ?');
    params.push(toNonNegativeNumber(min_price, 'min_price'));
  }
  if (max_price !== undefined) {
    where.push('p.price <= ?');
    params.push(toNonNegativeNumber(max_price, 'max_price'));
  }
  if (in_stock === '1' || in_stock === 'true') {
    where.push('p.stock > 0');
  }

  const whereSql = `WHERE ${where.join(' AND ')}`;

  const total = db
    .prepare(`${cte} SELECT COUNT(*) AS n FROM products p ${whereSql}`)
    .get(...params).n;

  const rows = db
    .prepare(
      `${cte}
       SELECT p.id, p.sku, p.name, p.slug, p.price, p.compare_at_price, p.stock,
              p.material, p.color, p.width_cm, p.height_cm, p.depth_cm,
              c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
              (SELECT pi.url FROM product_images pi
                WHERE pi.product_id = p.id
                ORDER BY pi.is_main DESC, pi.position LIMIT 1) AS main_image,
              (SELECT ROUND(AVG(r.rating), 1) FROM reviews r
                WHERE r.product_id = p.id) AS avg_rating,
              (SELECT COUNT(*) FROM reviews r
                WHERE r.product_id = p.id) AS review_count
         FROM products p
         JOIN categories c ON c.id = p.category_id
         ${whereSql}
        ORDER BY ${SORTS[sort]}
        LIMIT ? OFFSET ?`
    )
    .all(...params, limit, (page - 1) * limit);

  res.json({
    data: rows,
    meta: { page, limit, total, total_pages: Math.ceil(total / limit) },
  });
});

// GET /api/products/:idOrSlug  → puede ser id numérico o slug
router.get('/:idOrSlug', (req, res) => {
  const { idOrSlug } = req.params;
  const isId = /^\d+$/.test(idOrSlug);

  const product = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM products p
         JOIN categories c ON c.id = p.category_id
        WHERE p.is_active = 1 AND ${isId ? 'p.id = ?' : 'p.slug = ?'}`
    )
    .get(isId ? Number(idOrSlug) : idOrSlug);

  if (!product) throw new HttpError(404, 'Producto no encontrado');

  const images = db
    .prepare(
      `SELECT id, url, alt_text, position, is_main
         FROM product_images
        WHERE product_id = ?
        ORDER BY is_main DESC, position`
    )
    .all(product.id);

  const reviews = db
    .prepare(
      `SELECT r.id, r.rating, r.comment, r.created_at, cu.full_name AS customer
         FROM reviews r
         JOIN customers cu ON cu.id = r.customer_id
        WHERE r.product_id = ?
        ORDER BY r.created_at DESC`
    )
    .all(product.id);

  const variants = db
    .prepare(
      `SELECT id, name, color, price, stock
         FROM product_variants
        WHERE product_id = ? AND is_active = 1
        ORDER BY sort_order, id`
    )
    .all(product.id);

  res.json({ data: { ...product, images, reviews, variants } });
});

module.exports = router;
