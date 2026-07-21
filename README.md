<div align="center">

# 🛡️ FocusGuard

### Tu guardián del foco. Bloquea distracciones, construye tu racha.

Extensión de Chrome (Manifest V3) que bloquea webs distractoras por horario, con gamificación
(rachas y tiempo enfocado) y un **bloqueo permanente e irreversible** para las apps que de verdad te roban el día.

![Manifest V3](https://img.shields.io/badge/Manifest-V3-4CAF50?style=flat-square)
![Sin dependencias](https://img.shields.io/badge/dependencias-0-brightgreen?style=flat-square)
![Datos 100% locales](https://img.shields.io/badge/datos-100%25%20locales-success?style=flat-square)
![Licencia MIT](https://img.shields.io/badge/licencia-MIT-blue?style=flat-square)
![Hecho con Claude Code](https://img.shields.io/badge/hecho%20con-Claude%20Code-D97757?style=flat-square)

[**🌐 Web / Landing**](https://santivargas0506-space.github.io/focusguard/) · [**📦 Instalar**](#-instalación-2-minutos) · [**🧠 Cómo funciona**](#-cómo-funciona-por-dentro)

</div>

---

> *"Cada bloqueo cumplido es un voto por la persona que quieres ser."*
> — uno de los 35 mensajes que te recibe en la pantalla de bloqueo.

## El problema

Casi todos los bloqueadores de sitios fallan por lo mismo: **son demasiado fáciles de desactivar justo en el momento de la tentación.** Dos clics y ya estás de vuelta en el scroll. El bloqueo que puedes quitar en cinco segundos no es un bloqueo, es una sugerencia.

**FocusGuard** parte de una idea distinta: el foco no se protege con voluntad, se protege con **fricción bien puesta**.

## ✨ Qué hace

- **🕒 Bloqueo por horario.** Defines uno o varios bloques por día (ej. `09:00–14:00`, L–V). Dentro del horario, las webs que elijas redirigen a una pantalla de foco a pantalla completa. Fuera del horario, navegas normal.
- **🔥 Racha (streak).** Cada día completo sin romper un bloqueo suma uno. Romperlo la resetea a cero. Simple, y sorprendentemente motivador.
- **⌛ Tiempo enfocado.** Minutos de foco acumulados hoy y gráfico de los últimos 7 días.
- **🧱 Fricción para romper.** No hay botón mágico. Para saltarte un bloqueo horario tienes que escribir literalmente la palabra `ROMPER` y confirmar. Si lo haces, ganas 5 minutos… y luego se vuelve a cerrar.
- **📺 Focus Board para YouTube.** YouTube no es todo o nada. Puedes restringirlo **solo** a una lista blanca de videos y playlists (los que sí te sirven) y bloquear el resto. Con tope de 3 descansos al día.
- **💬 Mensajes que te hablan.** 35 frases motivacionales rotan en la pantalla de bloqueo. Nada de regaños genéricos.
- **🔐 Todo local.** Sin cuentas, sin servidores, sin API keys, sin telemetría. Tus datos viven en tu navegador y en ningún otro lado.

## 🔒 Bloqueo permanente — el punto de no retorno

Tres dominios están bloqueados de forma **definitiva** y **no se pueden desbloquear desde la interfaz**:

```
instagram.com   ·   tiktok.com   ·   facebook.com
```

(Incluye subdominios: `m.instagram.com`, `www.tiktok.com`, etc.)

Las reglas del bloqueo permanente:

| | |
|---|---|
| ⏰ Ignora horarios | Aplica 24/7, haya o no un bloque activo. |
| 🚫 Sin botón "Romper" | No hay descanso de 5 minutos. No hay excepciones. |
| 🗑️ No se puede eliminar | Ni desde el popup ni con "Restablecer todo". |
| 🚪 Única salida | Desinstalar la extensión. A propósito. |

Esto es deliberado. Está pensado para quien ya sabe que puede desbloquearse "solo cinco minutos" en cualquier otra herramienta — y necesita que esa opción simplemente **no exista**.

## 🧠 Cómo funciona por dentro

FocusGuard v2 tiene una decisión de diseño de la que estoy orgulloso: **una sola función decide todo bloqueo**.

`evaluateNavigation()` es la única fuente de verdad. La consultan por igual:

1. **`chrome.declarativeNetRequest`** — reglas dinámicas para los bloqueos incondicionales (permanentes + dominios con horario activo).
2. **`chrome.webNavigation`** — intercepta la navegación directa (pegar una URL, un link externo, una pestaña nueva) hacia dominios con excepciones, que las reglas estáticas no saben resolver.
3. **El content script de YouTube** — reporta la navegación interna del SPA (cuando cambias de video sin recargar) y la evalúa con **exactamente la misma función**.

El resultado: la navegación real y la navegación interna de YouTube **nunca divergen**. Orden de decisión duro y auditable: `permanente → horario+excepción → horario simple → permitir`, con un log de traza por cada decisión.

Debajo de eso:

- **`chrome.alarms`** para el tick de 1 minuto (acumula foco, expira descansos, rota el día) y la transición exacta de horario.
- **`chrome.storage.local`** con esquema **versionado** para poder migrar sin romper datos.
- **Cero librerías externas.** Manifest V3 puro. La lógica de decisión está aislada en funciones puras con tests fríos (34 casos) que se pueden correr con Node.

## 🚀 Instalación (2 minutos)

FocusGuard aún no está en la Chrome Web Store — se instala en modo desarrollador, que es igual de sencillo:

1. Descarga o clona este repo:
   ```bash
   git clone https://github.com/santivargas0506-space/focusguard.git
   ```
2. Abre Chrome y ve a `chrome://extensions`.
3. Activa el **Modo de desarrollador** (arriba a la derecha).
4. Pulsa **Cargar descomprimida** y selecciona la carpeta [`extension/`](extension/) (la que contiene `manifest.json`).
5. Fija FocusGuard en la barra (icono del puzzle → pin). ¡Listo!

> Prueba rápida: en el tab **Horarios** crea un bloque que cubra la hora actual, añade `youtube.com` en **Webs**, y abre YouTube. Deberías ver la pantalla de foco. Guía completa en [`extension/INSTALL.md`](extension/INSTALL.md) y checklist de pruebas en [`extension/TESTING.md`](extension/TESTING.md).

## 🗂️ Estructura del repo

```
focusguard/
├── README.md            → este archivo
├── LICENSE              → MIT
├── docs/
│   └── index.html       → landing page (GitHub Pages)
└── extension/           → la extensión (esto es lo que cargas en Chrome)
    ├── manifest.json
    ├── background.js        → service worker: reglas, alarmas, mensajes
    ├── popup.html/.css/.js  → popup con 5 tabs
    ├── block.html/.css/.js  → pantalla de bloqueo
    ├── options.html/.css/.js
    ├── content.js           → detector de navegación SPA de YouTube
    └── utils/
        ├── decision.js      → evaluateNavigation() — la única fuente de verdad
        ├── scheduler.js     → evaluación de bloques horarios
        ├── streak.js        → rollover diario + histórico de 7 días
        ├── youtube.js       → parser de URLs + lógica de exenciones
        ├── storage.js       → wrapper de storage con esquema versionado
        ├── permanent.js     → lista hardcodeada de sitios permanentes
        ├── domains.js       → normalización + escape de regex
        └── messages.js      → 35 frases + 8 permanentes
```

## 🔐 Privacidad

FocusGuard **no** envía nada a ningún servidor. No hay analítica, no hay cuentas, no hay backend. Todo (horarios, rachas, listas, estadísticas) vive en `chrome.storage.local`, en tu equipo. Puedes exportar e importar tu configuración como JSON desde el tab **Ajustes**.

## 🛠️ Construido con Claude Code

FocusGuard es parte del reto **Claude Code para no programadores**. No escribí el código a mano: lo construí conversando con [Claude Code](https://claude.com/claude-code) a partir de un único prompt de especificación muy detallado (rol, funcionalidad, gotchas técnicos y criterios de éxito), y luego lo iteré — de la v1 (bloqueo horario) a la v2 (motor de decisión unificado + Focus Board de YouTube). Es la prueba de que hoy puedes tener una herramienta propia, hecha a tu medida, sin ser desarrollador.

## 🤝 Contribuir

Es open source y me encantaría que crezca con la comunidad. Si lo pruebas y se te ocurre una mejora, abre un **issue** o un **pull request**. Y si te resulta útil, pásalo a alguien a quien le pueda servir.

## 📄 Licencia

[MIT](LICENSE) — úsalo, modifícalo y compártelo libremente.

<div align="center">

**Hecho con foco (y con Claude Code) por Santiago Vargas Garzón.**

</div>
