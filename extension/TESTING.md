# FocusGuard v2 — checklist de prueba manual (7 casos obligatorios)

## Cómo cargar la extensión

1. Chrome → `chrome://extensions` → activar **Modo de desarrollador**.
2. **Cargar descomprimida** → seleccionar esta carpeta (`Bloqueador_dos/FocusGuard`).
3. Si ya tienes la versión anterior de FocusGuard cargada, **desactívala primero** (las dos pelearían por bloquear).
4. Para ver el log de decisiones: en `chrome://extensions`, en la tarjeta de FocusGuard, clic en **service worker** — abre la consola del background.

## Preparación

- En el popup: verificar que `youtube.com` está en la lista de sitios bloqueados y que el **Focus Board está activado**.
- Asegurarte de estar **dentro de un bloque horario activo** (por defecto: L-V 09:00–14:00 y 16:00–19:00; puedes crear uno temporal que cubra la hora actual).
- Ten a mano un video exento (de la lista del Focus Board) y uno cualquiera que no lo esté.

## Los 7 casos

| # | Caso | Resultado esperado |
|---|------|-------------------|
| 1 | **Link directo a video exento** (pegar la URL en una pestaña nueva, no clic dentro de YouTube) | Carga sin pasar por la pantalla de bloqueo. *Este es exactamente el bug que motivó el rediseño.* |
| 2 | Link directo a video **no** exento | Redirige a la pantalla de bloqueo |
| 3 | Navegar dentro de YouTube (SPA, sin recargar) desde un video exento hacia uno no exento | El content script lo detecta y bloquea sin recargar |
| 4 | Abrir instagram.com, tiktok.com, facebook.com | Bloqueados siempre (∞), con o sin horario, sin botón de romper bloqueo |
| 5 | Fuera de horario activo | YouTube y todo lo demás carga normal, cero redirecciones |
| 6 | Romper el bloqueo de YouTube 3 veces en el día | Al tercer break, todo YouTube queda libre el resto del día (exentos y no exentos por igual) |
| 7 | Consola del service worker durante los casos 1–6 | Cada decisión aparece como un solo `[FocusGuard] evaluateNavigation {...}` con: `url`, `domain`, `permanent`, `scheduleActive`, `exempt`, `ytExhausted`, `decision`, `reason` |

## Variantes de link que deben contar como exentas (caso 1)

- `youtube.com/watch?v=ID` (con o sin `&t=`, `&si=`, etc.)
- `youtu.be/ID`
- `youtube.com/shorts/ID`
- `youtube.com/embed/ID`
- `youtube.com/playlist?list=ID` y `watch?v=...&list=ID` para playlists exentas
- `m.youtube.com/...`

## Qué cambió por debajo (si algo falla)

- YouTube con Focus Board activo ya **no** se bloquea con reglas `declarativeNetRequest`: lo intercepta `chrome.webNavigation.onBeforeNavigate` en el background, que decide con `utils/decision.js` (`evaluateNavigation`). La navegación SPA la reporta `content.js` por mensaje y se evalúa con la **misma** función.
- DNR queda solo para bloqueos sin excepciones: permanentes + dominios horarios sin Focus Board.
- Los tests fríos de la función de decisión (34 casos) se pueden correr con Node si hace falta re-verificar la lógica pura.
