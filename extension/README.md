# FocusGuard — extensión

Esta carpeta **es** la extensión: es lo que cargas en Chrome con "Cargar descomprimida".
La documentación completa, la historia del proyecto y la landing están en el
[README principal del repo](../README.md).

## Instalación rápida

1. Chrome → `chrome://extensions` → activa **Modo de desarrollador**.
2. **Cargar descomprimida** → selecciona **esta** carpeta (`extension/`, la que contiene `manifest.json`).
3. Fija FocusGuard en la barra.

Guía detallada y checklist de pruebas: [`INSTALL.md`](INSTALL.md) · [`TESTING.md`](TESTING.md).

## Qué incluye

- **Bloqueo por horario** con pantalla de foco a pantalla completa, racha y minutos enfocados.
- **Fricción para romper** (escribir `ROMPER`, 5 min de acceso y se vuelve a cerrar).
- **Focus Board de YouTube:** lista blanca de videos/playlists exentos; el resto se bloquea (tope de 3 descansos/día).
- **Bloqueo permanente e irreversible** para `instagram.com`, `tiktok.com`, `facebook.com`.
- **5 tabs** en el popup: Estado · Focus Board · Horarios · Webs · Ajustes.

## Estructura

```
manifest.json
background.js           → service worker: reglas DNR, alarmas, mensajes
content.js             → detector de navegación SPA de YouTube
popup.html/.css/.js    → popup con 5 tabs
block.html/.css/.js    → pantalla de bloqueo
options.html/.css/.js  → página de opciones / stats
utils/
  ├── decision.js      → evaluateNavigation() — única fuente de verdad
  ├── scheduler.js     → evaluación de bloques horarios
  ├── streak.js        → rollover diario + histórico de 7 días
  ├── youtube.js       → parser de URLs + lógica de exenciones
  ├── storage.js       → wrapper de chrome.storage.local + esquema versionado
  ├── domains.js       → normalización + escape regex
  ├── messages.js      → 35 frases + 8 permanentes
  └── permanent.js     → lista hardcodeada de sitios permanentes
icons/                 → icon.svg + PNG 16/32/48/128
```

## Stack

- Manifest V3, **sin librerías externas**.
- `chrome.declarativeNetRequest` (bloqueos incondicionales) + `chrome.webNavigation` (navegación directa con excepciones).
- `chrome.alarms` para el tick de 1 min y la transición exacta de horario.
- `chrome.storage.local` con esquema versionado.
- ES Modules en el service worker y los scripts de UI.
