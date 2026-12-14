# Integración futura · App móvil «Visualiza tu espacio 3D»

Documento de preparación arquitectónica. **La app móvil todavía no se desarrolla**, pero la
web ya queda lista para convivir con ella.

## 1. Separación de proyectos

- **Web (este repo):** Angular 22 en `frontend/` + API Node/Express en `backend/`.
- **App móvil:** proyecto Android independiente (repo propio o carpeta `mobile/` futura).
  No comparte build ni dependencias con la web; solo el contrato de la API.

```
Muebler-a-Reyes/
├── backend/     API Express + SQLite (fuente de verdad del catálogo)
├── frontend/    Web Angular (incluye /visualiza-tu-espacio)
├── database/    Esquema, seed y script de reconstrucción
└── docs/        Documentación (este archivo)
```

## 2. Backend compartido

La app móvil consumirá **la misma API**, sin duplicar el catálogo:

| Endpoint | Uso en la app |
| --- | --- |
| `GET /api/products` | Listado con filtros (`category`, `q`, `min_price`, `max_price`, `in_stock`, paginación). |
| `GET /api/products/:idOrSlug` | Detalle: medidas (`width_cm`, `height_cm`, `depth_cm`), `material`, `color`, precio, stock. |
| `GET /api/categories` | Árbol de categorías. |
| `GET /api/theme` | Paleta de la marca para la app. |
| `POST /api/orders` | Pedido desde la app (mismo flujo de stock y precios del servidor). |
| `POST /api/auth/login` | Sesión (mismo token Bearer). |

La URL base de la API se configura en la app móvil (p. ej. `BuildConfig.API_BASE_URL` o
`gradle.properties`), nunca se codifica en la web. Las apps nativas no están sujetas a CORS.

## 3. Google Play (URL configurable, sin inventar enlaces)

- La web lee la ficha desde `environment.playStoreUrl`
  (`frontend/src/environments/environment.ts`, o su reemplazo de desarrollo).
- Mientras esté vacía, el botón **Descargar aplicación** se muestra deshabilitado con
  **«Google Play · Próximamente»**.
- Cuando la app se publique: pegar la URL real de la ficha en ese campo y reconstruir.
  No se ha creado ningún identificador ni enlace ficticio.

## 4. Android App Links (preparado, no configurado)

La ruta web ya existe como **URL real** (no hash): `https://<dominio>/visualiza-tu-espacio`.
Eso es lo que permite que un enlace de Android la reclame.

Cuando la app exista:

1. En el `AndroidManifest.xml`, un `intent-filter` con `android:autoVerify="true"`,
   esquema `https`, host del dominio y `pathPrefix="/visualiza-tu-espacio"`.
2. Publicar `https://<dominio>/.well-known/assetlinks.json` con el **nombre de paquete
   real** y la **huella SHA-256 del certificado de firma** reales.
   - `frontend/public/` es la carpeta de estáticos de Angular: ahí puede vivir
     `.well-known/assetlinks.json` cuando existan los datos reales.
   - **No se crea ahora** ningún archivo de verificación vacío o falso: un assetlinks
     incorrecto rompe la verificación.
3. Probar con `adb shell pm verify-app-links --re-verify <paquete>`.

Mientras no exista la app, la ruta funciona como página web normal.

## 5. Datos de muebles y modelos 3D

- Hoy `products` ya guarda medidas, material, color, precio y stock → **no duplicar**.
- No existe aún un campo de modelo 3D. Cuando se desarrolle la app, la opción recomendada es
  añadir `model_3d_url` (nullable) a `products` o una tabla `product_models`
  (`product_id`, `format`, `url`, `size_bytes`), y exponerla en el detalle de la API.
  La web podría ignorarla y la app usarla.
- Las imágenes `product_images` seguirán siendo la fuente de fotografía.

## 6. Checklist cuando se publique la app

- [ ] Definir paquete Android y keystore de firma.
- [ ] Configurar `API_BASE_URL` de producción en la app.
- [ ] Subir `.well-known/assetlinks.json` con el fingerprint real.
- [ ] Pegar la URL de Play Store en `environment.playStoreUrl`.
- [ ] Activar el intent-filter de App Links y verificar.
