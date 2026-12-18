# Política de seguridad

## Versiones soportadas

El sitio se despliega desde la rama `main`. Solo la versión de `main` recibe correcciones de seguridad.

## Qué datos maneja el sitio

- No hay cuentas, base de datos ni formularios que envíen datos a un servidor.
- Se guarda en el navegador (`localStorage`): la preferencia de tema claro/oscuro y la elección del
  banner de cookies (clave `cookieConsent_v1`).
- Carga recursos de terceros: Google AdSense, Cloudflare Web Analytics (beacon de `cloudflareinsights.com`)
  y enlaces para compartir en X y WhatsApp.

## Medidas aplicadas

En Cloudflare Pages, `_worker.js` aplica a todas las respuestas:

- Content-Security-Policy con nonces y `strict-dynamic`, sin `unsafe-inline` en scripts.
- Trusted Types (`require-trusted-types-for 'script'`).
- `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` y `Cross-Origin-Resource-Policy`.

Limitaciones conocidas:

- Los estilos inline (`style-src 'unsafe-inline'`) se permiten porque el CSS está incrustado en `index.html`.
- En GitHub Pages no se aplican estas cabeceras, porque no hay Worker.
- Cross-Origin-Embedder-Policy no se usa: el sitio no necesita aislamiento de origen cruzado, y esa
  cabecera puede bloquear AdSense y otros recursos de terceros.

## Cómo reportar una vulnerabilidad

No abras un issue público con los detalles. Usa el reporte privado de GitHub: pestaña **Security →
Report a vulnerability** de este repositorio. Esta opción debe estar activada en **Settings → Code
security**.

Incluye los pasos para reproducir el problema, el navegador y la URL afectada. Intentaré responder en
un plazo razonable.

## Fuera de alcance

- Contenido y políticas de Google AdSense, Cloudflare o WhatsApp.
- Problemas que dependan solo de un navegador o extensión concreta.
