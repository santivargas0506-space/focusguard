# Changelog

Todos los cambios notables de FocusGuard. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/).

## [2.0.0]

Rediseño del motor de bloqueo para que YouTube pueda tener excepciones sin romper nada.

### Añadido
- **Focus Board para YouTube:** lista blanca de videos y playlists exentos; el resto de YouTube se bloquea. Con tope de 3 descansos al día.
- **Motor de decisión unificado** (`evaluateNavigation`): una sola función que deciden por igual `declarativeNetRequest`, `chrome.webNavigation` y el content script del SPA de YouTube — la navegación real y la interna nunca divergen.
- **Detección de navegación directa** vía `chrome.webNavigation` (pegar URL, link externo, pestaña nueva).
- Métricas de tiempo en YouTube y gráfico de 7 días propio.
- Tests fríos de la función de decisión (34 casos) ejecutables con Node.

### Corregido
- Un link directo a un video exento ya **no** pasa por la pantalla de bloqueo (el bug que motivó el rediseño).
- `declarativeNetRequest` se reserva solo para bloqueos incondicionales, evitando que compita con el camino procedural.

## [1.0.0]

Primera versión funcional.

### Añadido
- Bloqueo de webs por bloques horarios (uno o varios rangos por día y días de la semana).
- Pantalla de bloqueo a pantalla completa con countdown, racha, minutos enfocados y mensaje motivacional.
- **Racha (streak)** con rollover diario e histórico de 7 días.
- **Fricción para romper:** doble confirmación escribiendo `ROMPER`, con acceso temporal de 5 minutos.
- **Bloqueo permanente e irreversible** para `instagram.com`, `tiktok.com` y `facebook.com`.
- 35 mensajes motivacionales + 8 para sitios permanentes.
- Exportar / importar configuración como JSON.
- Manifest V3 puro, sin dependencias externas.
