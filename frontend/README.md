# Frontend · Mueblería Reyes

Web del catálogo de muebles, construida con **Angular 22** (standalone, zoneless, signals).

## Arranque

Necesita el backend corriendo en `http://localhost:3000` (ver `../backend/README.md`):

```bash
# terminal 1
cd backend && npm start

# terminal 2
cd frontend
npm install
npm start          # http://localhost:4200 (proxy /api → :3000)
```

`npm run build` genera la versión de producción en `dist/`.

## Estructura

```
src/
├── app/
│   ├── core/            modelos, CatalogService, ThemeService, AuthService…
│   ├── shared/          Scene (ilustraciones SVG), Reveal, pipe Usd
│   ├── layout/          navbar y footer
│   ├── auth/            modal de acceso y registro
│   ├── admin/           panel de administración
│   ├── pages/           páginas con ruta propia (visualiza-tu-espacio)
│   └── home/            hero, categorías, colección, ambientes, historia
├── environments/        configuración por entorno (URL de Google Play)
├── styles/
│   └── theme.css        tokens de diseño (paleta desde la base de datos)
└── styles.css           estilos globales y utilidades editoriales
```

## Rutas

| Ruta | Contenido |
| --- | --- |
| `/` | Home del catálogo (secciones con anclas `#coleccion`, `#categorias`…) |
| `/visualiza-tu-espacio` | Presentación de la futura app móvil «Visualiza tu espacio 3D» |

La integración móvil (Google Play, App Links, API compartida) está documentada en
[`../docs/mobile-app-integration.md`](../docs/mobile-app-integration.md). La URL de la
ficha de Google Play se configura en `src/environments/environment.ts`; vacía = «Próximamente».

## Notas de diseño

- La paleta llega de `GET /api/theme` (tabla `design_tokens`) y se aplica como
  variables CSS en `:root`; `theme.css` conserva los valores por defecto si la
  API no responde.
- La colección y las categorías se alimentan de la API real: al pulsar una
  categoría se filtra el carrusel de productos.
- Las ilustraciones de mobiliario son SVG propios (`app-scene`): no dependen de
  imágenes externas y heredan el color del tema.
- Animaciones solo con `transform`/`opacity` y respetando `prefers-reduced-motion`.

## Acceso y administración

- El botón **Acceso** del navbar abre el login (clientes y administradores).
- Con una cuenta `admin` se abre el panel: alta de productos y control de
  existencias (`stock`) y estado en catálogo. Los clientes no tienen acceso.
- La sesión se guarda en `localStorage` y el interceptor adjunta el token a
  todas las peticiones.

## Contacto

El número de WhatsApp está en `src/app/core/site-config.ts` (`SITE.whatsappNumber`).
**Reemplázalo por el número real** en formato internacional (sin `+` ni espacios).

