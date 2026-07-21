# Instalación de FocusGuard

## Pasos

1. Abre Chrome y ve a `chrome://extensions`.
2. Activa el **Modo desarrollador** (toggle arriba a la derecha).
3. Pulsa **Cargar descomprimida**.
4. Selecciona esta carpeta `extension/` (la que contiene `manifest.json`).
5. Fija FocusGuard en la barra (icono del puzzle → pin).

## Verificación rápida

- El icono de círculos verdes debe aparecer en la barra.
- Al abrirlo, ves el popup con 5 tabs: **Estado**, **Focus Board**, **Horarios**, **Webs**, **Ajustes**.
- En el tab **Webs** hay una sublista "Bloqueo permanente" con `instagram.com`, `tiktok.com`, `facebook.com` y badge `🔒 PERMANENTE` (sin botón × para eliminar).

## Probar bloqueo horario (60 segundos)

1. Tab **Horarios** → `+ Añadir bloque`.
2. Nombre: "Test". Inicio: hora actual (o un minuto antes). Fin: 30 min después. Días: marca el de hoy. Guardar.
3. Abre una pestaña nueva → `youtube.com`.
4. Verás la pantalla de bloqueo en pantalla completa con countdown vivo, racha, minutos hoy y dos botones: "Volver atrás" y "Romper bloqueo".
5. Pulsa "Romper bloqueo" → paso 1 pide confirmación → paso 2 escribe exactamente `ROMPER` → el botón se habilita → confirmas → tienes 5 min de acceso. Después se vuelve a bloquear.

## Probar bloqueo permanente

1. Abre una pestaña nueva → `instagram.com` (o `tiktok.com`, o `facebook.com`).
2. Verás la pantalla de bloqueo con **acento ámbar** (en lugar de verde), el contador muestra `∞` y la etiqueta "Bloqueo permanente", **no hay botón "Romper bloqueo"** — en su lugar el texto: "Este sitio está bajo bloqueo permanente. No hay opción de desbloqueo."
3. Funciona aunque NO haya bloques horarios activos.
4. En el popup, tab **Webs**, esos tres dominios aparecen con badge y sin botón × para eliminarlos.

## Desinstalar

`chrome://extensions` → busca FocusGuard → **Quitar**. Es la única salida del bloqueo permanente, por diseño.
