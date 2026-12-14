# Base de datos · Mueblería Reyes

Base de datos SQLite para el catálogo y las ventas de la mueblería.

## Archivos

| Archivo       | Contenido                                                        |
| ------------- | ---------------------------------------------------------------- |
| `schema.sql`  | Tablas, índices, triggers y vistas.                                |
| `seed.sql`    | Datos de ejemplo (categorías, muebles, clientes, pedidos...).    |
| `build_db.js` | Regenera `muebleria.db` ejecutando `schema.sql` + `seed.sql`.     |
| `muebleria.db`| La base de datos lista para usar (se genera con el script).       |

## Cómo regenerarla

Requiere Node.js 22.5 o superior (ya incluye el módulo `node:sqlite`):

```bash
node database/build_db.js
```

## Modelo de datos

```
categories ─┬─< categories (subcategorías)
            └─< products ─┬─< product_images
                          ├─< order_items >── orders >── customers ─< addresses
                          └─< reviews   >── customers
```

| Tabla            | Para qué sirve                                                          |
| ---------------- | ----------------------------------------------------------------------- |
| `categories`     | Categorías y subcategorías del catálogo (`parent_id`).                   |
| `products`       | Muebles: precio, stock, medidas, material, color, SKU...                 |
| `product_images` | Fotos de cada producto (`is_main` = imagen principal).                   |
| `customers`      | Clientes registrados.                                                   |
| `addresses`      | Direcciones de envío (varias por cliente).                               |
| `orders`         | Pedidos con estado: pendiente → pagado → enviado → entregado/cancelado.  |
| `order_items`    | Muebles de cada pedido con el precio al momento de la compra.            |
| `reviews`        | Reseñas de 1 a 5 estrellas (una por cliente y producto).                 |
| `design_tokens`  | Tokens de diseño centralizados (hoy la paleta de colores del frontend).  |

### Vistas de apoyo

- `v_catalogo`: productos activos con categoría, imagen principal y promedio de estrellas.
- `v_resumen_pedidos`: pedidos con cliente, número de artículos y total.

### Consultas de ejemplo

```sql
-- Catálogo para la web
SELECT name, category, price, stock, avg_rating FROM v_catalogo ORDER BY category;

-- Pedidos del panel de administración
SELECT * FROM v_resumen_pedidos ORDER BY created_at DESC;

-- Productos con stock bajo
SELECT name, stock FROM products WHERE stock <= 3 AND is_active = 1;
```

## Notas importantes para el backend

- **Llaves foráneas**: SQLite las ignora por defecto. Cada conexión debe ejecutar
  `PRAGMA foreign_keys = ON;` (o usar `conn.execute("PRAGMA foreign_keys = ON")`).
- **Contraseñas**: `customers.password_hash` debe guardar un hash real (bcrypt, argon2...).
  Los valores del seed son de ejemplo.
- **Precios**: se guardan como `REAL` en dólares estadounidenses (USD). Si el negocio crece,
  conviene migrarlos a centavos (`INTEGER`) para evitar errores de redondeo.
- **Fechas**: texto ISO-8601 en UTC, generadas con `datetime('now')`.
