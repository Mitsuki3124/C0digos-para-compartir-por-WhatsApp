# Códigos HTML de Amor para WhatsApp

Sitio estático con plantillas HTML románticas y mensajes animados para compartir por WhatsApp.
No tiene backend ni base de datos: todo el contenido son archivos estáticos.

## Despliegues

- **Cloudflare Pages** (principal): https://c0digos-para-compartir-por-whatsapp.pages.dev/
  Usa `_worker.js`, que envía las cabeceras de seguridad, la CSP y el catálogo para agentes.
- **GitHub Pages** (respaldo): el workflow `.github/workflows/main.yml` verifica y publica el sitio.
  No hay Worker allí, así que no se aplican cabeceras HTTP propias. Los enlaces canónicos y de
  vista previa apuntan al dominio de Cloudflare.

## Estructura

| Archivo / carpeta | Qué es |
|---|---|
| `index.html` | Página principal: plantillas, galería de fondos y modales legales. El CSS está incrustado entre los marcadores `CSS:BEGIN` / `CSS:END`. |
| `styles.css` | Fuente del CSS. Se edita aquí y luego se sincroniza con `npm run build`. |
| `app.js`, `search.js`, `favorites.js`, `theme.js`, `utils.js`, `dom.js` | Lógica en módulos ES. |
| `share.js` | Versión minificada de la galería de fondos. |
| `dev/share.source.js` | Versión legible de `share.js` (no se publica). Hay que mantenerla igual a mano. |
| `sw.js` | Service Worker: caché de recursos de terceros. |
| `_worker.js` | Worker de Cloudflare: CSP con nonces, Trusted Types, cabeceras y catálogo ARD. |
| `_headers` | Caché y CORS para los archivos estáticos. |
| `ai-catalog.json` | Fuente del catálogo para agentes de IA. El Worker lo sirve en 4 rutas. |
| `site.config.json` | Dominio del sitio (`siteHost`). Única fuente para el dominio. |
| `wallpapers/` | Fondos `fondo1.webp` … `fondoN.webp`, numerados sin huecos. |
| `scripts/` | `sync-content.mjs`, `sync-ard.mjs` y `sync-css.mjs`. |

## Comandos

Requiere Node.js 18 o superior.

- `npm run build`: sincroniza contenido (dominio, conteos, sitemap), catálogo ARD y CSS.
- `npm run check`: hace lo mismo sin escribir y falla si algo está desincronizado. El workflow lo usa.
- `npm run dev`: servidor local con Wrangler (incluye el Worker).
- `npm run deploy`: despliega a Cloudflare Pages.

## Tareas habituales

- **Añadir una plantilla**: agrega una `<div class="code-card">` en `index.html` con su título dentro
  de un encabezado, y luego ejecuta `npm run build`. El conteo de plantillas, el JSON-LD y las
  vistas previas se actualizan solos.
- **Añadir un fondo**: copia `wallpapers/fondoN.webp` con el siguiente número y ejecuta `npm run build`.
  Se actualizan `TOTAL_FONDOS` y el sitemap.
- **Cambiar de dominio**: edita `siteHost` en `site.config.json` y ejecuta `npm run build`.
- **Cambiar el CSS**: edita `styles.css` y ejecuta `npm run build`.

## Reglas de código

- Todo `<script>` ejecutable de `index.html` debe llevar `_nonce="1"`, `"2"` o `"4"`. El Worker lo
  convierte en un nonce real. Sin ese marcador, la CSP lo bloquea.
- No uses atributos `on…=` (como `onclick`) en el HTML.
- No uses `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write` ni `eval`. Usa
  `textContent`, `replaceChildren()` o el DOM.
- Toda URL de script nueva debe pasar por `window.trustedScriptURL(...)` y añadirse a su lista
  `allowed` en `index.html`.

## Seguridad

Ver [SECURITY.md](SECURITY.md) para la política de reporte y lo que el sitio guarda y carga.

## Licencia

MIT, según el campo `license` de `package.json`. El repositorio todavía no incluye un archivo `LICENSE`;
conviene añadirlo para que la licencia sea explícita.
