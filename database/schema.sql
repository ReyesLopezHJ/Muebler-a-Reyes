

PRAGMA foreign_keys = ON;

CREATE TABLE categories (
    id          INTEGER PRIMARY KEY,
    name        TEXT    NOT NULL,
    slug        TEXT    NOT NULL UNIQUE,
    description TEXT,
    parent_id   INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE products (
    id               INTEGER PRIMARY KEY,
    sku              TEXT    NOT NULL UNIQUE,
    name             TEXT    NOT NULL,
    slug             TEXT    NOT NULL UNIQUE,
    description      TEXT,
    category_id      INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    price            REAL    NOT NULL CHECK (price >= 0),
    compare_at_price REAL    CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
    stock            INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    material         TEXT,
    color            TEXT,
    width_cm         INTEGER,
    height_cm        INTEGER,
    depth_cm         INTEGER,
    weight_kg        REAL,
    is_active        INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at       TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE product_images (
    id         INTEGER PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    url        TEXT    NOT NULL,
    alt_text   TEXT,
    position   INTEGER NOT NULL DEFAULT 0,
    is_main    INTEGER NOT NULL DEFAULT 0 CHECK (is_main IN (0, 1))
);

CREATE TABLE customers (
    id            INTEGER PRIMARY KEY,
    full_name     TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    phone         TEXT,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'cliente' CHECK (role IN ('cliente', 'admin')),
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE addresses (
    id              INTEGER PRIMARY KEY,
    customer_id     INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    label           TEXT    NOT NULL DEFAULT 'Casa',
    street          TEXT    NOT NULL,
    exterior_number TEXT,
    interior_number TEXT,
    neighborhood    TEXT,
    city            TEXT    NOT NULL,
    state           TEXT    NOT NULL,
    postal_code     TEXT    NOT NULL,
    country         TEXT    NOT NULL DEFAULT 'Ecuador',
    is_default      INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1))
);

CREATE TABLE orders (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id         INTEGER NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    status              TEXT    NOT NULL DEFAULT 'pendiente'
                        CHECK (status IN ('pendiente', 'pagado', 'enviado', 'entregado', 'cancelado')),
    shipping_address_id INTEGER REFERENCES addresses(id) ON DELETE SET NULL,
    subtotal            REAL    NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    shipping_cost       REAL    NOT NULL DEFAULT 0 CHECK (shipping_cost >= 0),
    total               REAL    NOT NULL DEFAULT 0 CHECK (total >= 0),
    notes               TEXT,
    created_at          TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at          TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE order_items (
    id         INTEGER PRIMARY KEY,
    order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity   INTEGER NOT NULL CHECK (quantity > 0),
    unit_price REAL    NOT NULL CHECK (unit_price >= 0),
    UNIQUE (order_id, product_id)
);

CREATE TABLE reviews (
    id          INTEGER PRIMARY KEY,
    product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment     TEXT,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    UNIQUE (product_id, customer_id)
);

CREATE TABLE password_resets (
    id          INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    token_hash  TEXT    NOT NULL UNIQUE,
    expires_at  TEXT    NOT NULL,
    used_at     TEXT,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_password_resets_customer ON password_resets(customer_id);

CREATE TABLE product_variants (
    id         INTEGER PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    name       TEXT    NOT NULL,
    color      TEXT,
    price      REAL    CHECK (price IS NULL OR price >= 0),
    stock      INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    is_active  INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    sort_order INTEGER NOT NULL DEFAULT 0,
    UNIQUE (product_id, name)
);

CREATE INDEX idx_variants_product ON product_variants(product_id);

CREATE TABLE design_tokens (
    id          INTEGER PRIMARY KEY,
    category    TEXT    NOT NULL,
    token       TEXT    NOT NULL,
    value       TEXT    NOT NULL,
    description TEXT,
    sort_order  INTEGER NOT NULL DEFAULT 0,
    UNIQUE (category, token)
);

CREATE INDEX idx_categories_parent   ON categories(parent_id);
CREATE INDEX idx_products_category   ON products(category_id);
CREATE INDEX idx_products_active     ON products(is_active);
CREATE INDEX idx_images_product     ON product_images(product_id);
CREATE INDEX idx_addresses_customer ON addresses(customer_id);
CREATE INDEX idx_orders_customer    ON orders(customer_id);
CREATE INDEX idx_orders_status      ON orders(status);
CREATE INDEX idx_order_items_order  ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);
CREATE INDEX idx_reviews_product    ON reviews(product_id);

CREATE TRIGGER trg_products_updated_at
AFTER UPDATE ON products
FOR EACH ROW
BEGIN
    UPDATE products SET updated_at = datetime('now') WHERE id = NEW.id;
END;

CREATE TRIGGER trg_orders_updated_at
AFTER UPDATE ON orders
FOR EACH ROW
BEGIN
    UPDATE orders SET updated_at = datetime('now') WHERE id = NEW.id;
END;

CREATE VIEW v_catalogo AS
SELECT
    p.id,
    p.sku,
    p.name,
    p.slug,
    p.price,
    p.compare_at_price,
    p.stock,
    c.name AS category,
    (SELECT pi.url
       FROM product_images pi
      WHERE pi.product_id = p.id
      ORDER BY pi.is_main DESC, pi.position
      LIMIT 1) AS main_image,
    (SELECT ROUND(AVG(r.rating), 1)
       FROM reviews r
      WHERE r.product_id = p.id) AS avg_rating
FROM products p
JOIN categories c ON c.id = p.category_id
WHERE p.is_active = 1;

CREATE VIEW v_resumen_pedidos AS
SELECT
    o.id AS order_id,
    o.status,
    cu.full_name AS customer,
    cu.email,
    COALESCE(SUM(oi.quantity), 0) AS total_items,
    o.total,
    o.created_at
FROM orders o
JOIN customers cu ON cu.id = o.customer_id
LEFT JOIN order_items oi ON oi.order_id = o.id
GROUP BY o.id;
