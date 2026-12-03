# Espacio móvil

Sigue tus sesiones de DSH, envía mensajes, responde solicitudes de aprobación o preguntas y revisa cambios de código desde una aplicación web instalable (PWA) en tu teléfono. La pasarela escucha solo en `127.0.0.1:3090` y usa Cloudflare Tunnel y Cloudflare Access para el acceso remoto.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Espacio móvil** en Complementos de DSH.
2. Instala `cloudflared` en tu Mac y crea un túnel y una aplicación de Cloudflare Access (consulta la [guía de Cloudflare](setup-cloudflare.en.md)).
3. Ejecuta el asistente de configuración en la carpeta del kit para guardar la URL móvil, dominio de equipo Access, etiqueta AUD, correos permitidos y token del túnel:
   ```bash
   node plugins/handheld/scripts/configure.mjs
   ```
4. Reinicia DSH Desktop.
5. Abre `https://<tu-dominio>/h/` en el navegador del teléfono, inicia sesión con Access y añádelo a la pantalla de inicio.
6. Abre la aplicación desde el icono y activa las notificaciones en Ajustes.

## Funciones

| Acción | Detalle | Ruta / Recurso |
|---|---|---|
| Sesiones y espacios | Ver sesiones y espacios de trabajo, crear sesiones o bifurcar desde un punto del historial. | `/h/`, `/h/api/sessions`, `/h/api/workspaces` |
| Chat en vivo | Ver respuestas en streaming, razonamiento y herramientas; enviar mensajes en cola o inmediatos (`steer`). | `/h/live`, `/h/api/sessions/:id/prompt` |
| Cola y ejecución | Editar, eliminar o priorizar mensajes en cola y cancelar ejecuciones activas. | `/h/api/sessions/:id/queue/:itemId`, `cancel` |
| Aprobaciones y preguntas | Responder manualmente aprobaciones, preguntas y revisiones de plan; nunca aprueba automáticamente. | `/h/api/pending/:id` |
| Notificaciones Web Push | Envía avisos VAPID (`ES256`) ante aprobaciones, preguntas, planes y fin de turno (hasta 20 dispositivos). | `/h/api/push/*` |
| Diffs, docs y etapas Git | Ver diffs por turno/herramienta, documentos Markdown (`.md`/`.markdown`) del espacio, listas de plan y etapas Git de solo lectura. | `DiffSheet`, `document`, `stages` |
| Comandos, modelos y subagentes | Listar y ejecutar comandos `/`, cambiar modelo, dictado por voz del navegador y lectura de subagentes. | `commands`, `model`, `subagents` |

Solo escribe en DSH cuando envías mensajes, modificas la cola, cancelas, cambias de modelo o respondes aprobaciones/preguntas; las vistas de Git, documentos y subagentes son de solo lectura.

## Limitaciones

- **Cantidad y tamaño**: Mensajes y comandos de hasta 100,000 caracteres; cuerpo API de 256 KiB; tramas WebSocket de 64 KiB (se dividen si superan el límite); caché de sesión de 512 KiB. Carga 20 mensajes por página (30 de historial de trabajo, 100 por escaneo de plan), documentos Markdown hasta 512 KiB y etapas Git hasta 40 repositorios, 20 commits y 30 archivos pendientes. Hasta 4 sesiones en vivo por conexión (30 inactivas, 200 totales) y 20 suscripciones push.
- **Límites de llamadas**: Sin cuota propia del complemento, pero sujeto a los límites de sesión de Cloudflare Tunnel/Access (24 h recomendadas) y de los servicios push del navegador (Apple, Google, Mozilla, Microsoft). Las claves públicas de Access se actualizan como mínimo cada 30 s y caducan a la hora.
- **Inicio de sesión y permisos**: Requiere cuenta de Cloudflare, dominio conectado e inicio de sesión en Cloudflare Access (`teamDomain`, `audience`, `allowedEmails`). Sin Access configurado se rechaza toda petición externa.
- **Actualidad de los datos**: Sesiones, mensajes, colas y aprobaciones se sincronizan en tiempo real vía WebSocket. Las etapas Git se leen bajo demanda con caché de 30 s para PR, 60 s para rama base y 10 s para repositorios.
- **Funciones no disponibles**: No permite adjuntar imágenes o archivos desde el teléfono; los subagentes son de solo lectura; no abre archivos fuera del espacio ni formatos distintos de Markdown; no ejecuta `git push`, `merge` o despliegues directamente; no cambia ajustes de DSH o complementos. En iOS requiere iOS 16.4+ y abrir desde el icono añadido en Safari.
- **Estado del servicio**: DSH Desktop debe permanecer abierto y conectado en el equipo anfitrión. Actualizaciones de DSH o `cloudflared` pueden requerir verificación.
- **Coste**: El complemento es gratuito. El acceso remoto requiere dominio propio y cuenta de Cloudflare (plan gratuito o de pago).
- **Privacidad y almacenamiento**: Las conversaciones y el código permanecen en DSH local; el tráfico remoto pasa solo por tu propio Cloudflare Tunnel y Access. Configuración (`config.json`, `settings.json`), claves VAPID (`vapid.json`), suscripciones (`subscriptions.json`) y `tunnel-token` se guardan con permisos `0600` (carpeta `0700`) en `~/.dsh/dsh-handheld/` (o `$DSH_HOME/dsh-handheld/`). Borradores y preferencias se guardan en el navegador móvil.
- **Región e idioma**: Sin restricciones regionales. La tarjeta del complemento soporta 9 idiomas; la app móvil y las notificaciones soportan 10 idiomas (español, inglés, coreano, japonés, chino simplificado y tradicional, francés, alemán, ruso y portugués).
- **Red**: Requiere conexión a internet en ambos dispositivos para el acceso remoto, autenticación Access y notificaciones Web Push.

## Configuración y conexión

| Elemento | Ruta / Valor por defecto | Descripción |
|---|---|---|
| Pasarela | `127.0.0.1:3090` (ruta `/h/`) | Pasarela HTTP y WebSocket solo local |
| Carpeta de datos | `~/.dsh/dsh-handheld/` (`$DSH_HOME/dsh-handheld/`) | Guarda `config.json`, `settings.json`, `vapid.json`, `subscriptions.json`, `tunnel-token` |
| `scripts/configure.mjs` | `--origin`, `--team`, `--aud`, `--emails` | Asistente de configuración Cloudflare Tunnel y Access |

## Desactivar y desinstalar

- Desactivar solo el túnel: cambia `"tunnel": false` en `~/.dsh/dsh-handheld/config.json` y reinicia DSH Desktop, o elimina el túnel en Cloudflare.
- Desactivar o desinstalar: apaga **Espacio móvil** en Complementos o ejecuta `./install.sh --remove`; borra `~/.dsh/dsh-handheld/` manualmente si no lo necesitas.
