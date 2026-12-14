# Backend · API Mueblería Reyes

API REST en Node.js + Express 5 sobre la base SQLite (`../database/muebleria.db`).

## Requisitos

- Node.js 22.5 o superior (usa el módulo integrado `node:sqlite`).

## Instalación y arranque

```bash
cd backend
npm install
npm start        # http://localhost:3000
npm run dev      # con recarga automática (node --watch)
```

Variables de entorno opcionales:

| Variable  | Default                     | Descripción          |
| --------- | --------------------------- | -------------------- |
| `PORT`    | `3000`                      | Puerto del servidor. |
| `DB_PATH` | `../database/muebleria.db`  | Ruta de la base.     |

## Endpoints

### Catálogo

| Método | Ruta                      | Descripción                                        |
| ------ | ------------------------- | -------------------------------------------------- |
| GET    | `/api/health`             | Estado del servidor.                               |
| GET    | `/api/categories`         | Árbol de categorías con conteo de productos.        |
| GET    | `/api/products`           | Lista con filtros, orden y paginación.              |
| GET    | `/api/products/:idOrSlug` | Detalle con imágenes y reseñas (id o slug).        |
| GET    | `/api/theme`              | Paleta de colores del frontend (cacheada).          |

Filtros de `/api/products`:

```
?q=sofá               búsqueda por nombre o descripción
&category=salas       id o slug de categoría (incluye subcategorías)
&min_price=1000&max_price=9000
&in_stock=1           solo productos con existencias
&sort=newest|price_asc|price_desc|name
&page=1&limit=12      paginación (máx. 50)
```

### Clientes y pedidos

| Método | Ruta               | Descripción                              |
| ------ | ------------------ | ---------------------------------------- |
| POST   | `/api/customers`   | Registrar cliente.                       |
| POST   | `/api/orders`      | Crear pedido (valida y descuenta stock).  |
| GET    | `/api/orders/:id`  | Detalle de un pedido.                    |

### Sesión y administración

| Método | Ruta                     | Descripción                                          |
| ------ | ------------------------ | ---------------------------------------------------- |
| POST   | `/api/auth/login`        | Inicia sesión (clientes y administradores).           |
| POST   | `/api/auth/google`       | Registro/acceso con cuenta de Google (requiere `GOOGLE_CLIENT_ID`). |
| GET    | `/api/auth/me`           | Usuario de la sesión actual (Bearer token).           |
| POST   | `/api/auth/password/request` | Solicita enlace de recuperación (respuesta genérica). |
| POST   | `/api/auth/password/reset`   | Cambia la contraseña con el token del enlace.     |
| GET    | `/api/admin/products`    | Todos los productos, incluidos los dados de baja.    |
| POST   | `/api/admin/products`    | Crea un producto.                                    |
| PATCH  | `/api/admin/products/:id`| Actualiza stock, precio, categoría, estado...         |
| DELETE | `/api/admin/products/:id`| Baja lógica (`is_active = 0`), conserva pedidos.      |
| POST   | `/api/admin/products/:id/images` | Sube una foto (`data:image/...;base64`, JPEG/PNG/WebP, máx. 4 MB). |
| PATCH  | `/api/admin/products/:id/images/:imageId` | Marca la foto como principal o edita su texto alternativo. |
| DELETE | `/api/admin/products/:id/images/:imageId` | Elimina la foto y su archivo de `uploads/`. |

- El login devuelve `{ token, user: { id, full_name, email, role } }`; manda el token como
  `Authorization: Bearer <token>` (lo hace el frontend con un interceptor).
- Roles: `cliente` y `admin`. Las rutas `/api/admin/*` exigen rol `admin`.
- Los tokens se firman con HMAC-SHA256 y expiran en 8 h.
  **Define `AUTH_SECRET`** con un valor largo y aleatorio en producción.
- Hay un usuario administrador de desarrollo en el seed de la base;
  su contraseña se entrega por separado: cámbiala antes de publicar.
- **Recuperación de contraseña**: los tokens se guardan hasheados (SHA-256) en
  `password_resets`, son de un solo uso y expiran en 30 minutos. Mientras no haya
  servicio de correo configurado, en desarrollo el enlace se imprime en consola y
  se devuelve como `reset_url` (nunca en producción). Define `APP_URL` con el
  dominio público para construir el enlace.
- **Google Sign-In**: el registro de cuentas nuevas en la web es solo con Google.
  Requiere el Client ID de Google Cloud Console configurado en el frontend
  (`environment.googleClientId`) y en el backend (`GOOGLE_CLIENT_ID`). El backend
  verifica el ID token con las llaves públicas de Google (sin dependencias extra).
  Sin Client ID, el botón queda deshabilitado y el endpoint responde 503.

Ejemplo de registro de cliente:

```json
POST /api/customers
{ "full_name": "Ana García", "email": "ana@example.com", "phone": "55 1234 5678", "password": "opcional" }
```

Ejemplo de pedido:

```json
POST /api/orders
{
  "customer": { "full_name": "Ana García", "email": "ana@example.com" },
  "shipping_address_id": 1,
  "shipping_cost": 250,
  "notes": "Entregar el sábado",
  "items": [
    { "product_id": 1, "quantity": 1 },
    { "product_id": 3, "quantity": 2 }
  ]
}
```

- Se puede enviar `customer_id` en lugar de `customer`.
- La dirección de envío puede ser una existente (`shipping_address_id`) o enviarse
  inline para crearla con el pedido:

  ```json
  "shipping_address": {
    "street": "Av. Amazonas N34-120",
    "city": "Quito",
    "state": "Pichincha",
    "postal_code": "170150",
    "neighborhood": "La Carolina"
  }
  ```
- Los precios **siempre** se toman de la base de datos, no del cliente.
- La creación del pedido es una transacción: si un producto no tiene stock,
  no se guarda nada y responde `409`.
- El pedido nace con estado `pendiente`.

## Manejo de errores

Los errores se responden como JSON: `{ "error": "mensaje" }`.

| Código | Cuándo                                          |
| ------ | ----------------------------------------------- |
| 400    | Datos inválidos o JSON mal formado.              |
| 404    | Recurso no encontrado.                          |
| 409    | Conflicto: stock insuficiente, email duplicado.  |
| 500    | Error interno.                                  |

## Pendientes sugeridos

- Autenticación real (login con scrypt + sesiones o JWT).
- CRUD de productos/categorías para el panel de administración.
- POST de reseñas y de direcciones de cliente.
- Cambio de estado de pedidos y pasarela de pago.
