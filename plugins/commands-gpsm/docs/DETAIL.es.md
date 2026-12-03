# Comandos GPSM

Permite elegir habilidades de los paquetes `gstack`, `pstack`, `superpowers` y `matt` según tu rol de desarrollo en DeepSeek Harness (DSH). Muestra las 17 guías por rol incluidas en el complemento (si existe `~/.agents/skills/gpsm`, esa tiene prioridad) como el grupo **GPSM** del menú `/` y, al enviar, añade al mensaje la guía seleccionada adaptada a este equipo. Si faltan los cuatro paquetes, compruébalos y complétalos con `/gpsm-setup`.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Comandos GPSM** en Complementos de DSH. La primera vez, escribe `/gpsm-setup` en el compositor para ver si los cuatro paquetes se pueden invocar en DSH y `/gpsm-setup instalar` para completar lo que falte.
2. Escribe `/` en el compositor y elige un rol dentro de **GPSM**, o filtra por comando o nombre (por ejemplo, `/gpsm-re` o `/rev`).
3. Cuando se inserte el chip (p. ej. `GPSM · Revisión`), escribe tu contexto antes o después y envía.
4. La IA mostrará las habilidades disponibles, recomendará 1 o 2 con sus motivos y esperará a que elijas cuál ejecutar.

Ejemplos:

- `/gpsm-plan` Rediseñar el flujo de autenticación OAuth
- `/gpsm-review` Revisar cambios antes de abrir el PR de pagos
- `/gpsm-test` Crear prueba de regresión para timeouts de API
- `/gpsm` Buscar el rol adecuado para la tarea actual

## Funciones

| Acción | Detalle | Herramientas / Ruta |
|---|---|---|
| Grupo GPSM en `/` | Inserta el grupo **GPSM** (`order: 1.5`, entre comandos y habilidades) con búsqueda por rol, comando o subsecuencia. | Menú `/` → **GPSM** |
| Chip de rol | Inserta `GPSM · <rol>` en el compositor y muestra el mismo chip compacto en los mensajes enviados. | `inputTriggers`, `conversation.user.text.node` |
| Expansión en vivo | Al enviar, vuelve a leer `GET /api/dsh-gpsm` (`no-store`) y adjunta el cuerpo completo `<gpsm-guide>` para la IA. | `GET /api/dsh-gpsm` |
| Comprobar e instalar paquetes | `/gpsm-setup` muestra, por paquete, las habilidades listas, las que solo existen con su nombre original (`/review`) y las que faltan; `/gpsm-setup instalar` descarga solo los paquetes que faltan en un commit fijo y crea envoltorios `~/.dsh/skills/<paquete>-<nombre>.md`. Si una guía tiene habilidades que faltan, la IA propone la instalación con la herramienta `gpsm_setup`, y solo se instala cuando tú mismo pulsas aprobar en la ventana de aprobación de DSH. | `/gpsm-setup`, `gpsm_setup` |
| Cuerpo adaptado a este equipo | Al enviar, rellena la tabla de ejecutables de la guía con rutas reales, marca las habilidades que faltan como no instaladas y las que solo existen con su nombre original como aún sin nombre GPSM en este equipo (con su `/nombre` actual). Las filas del menú también muestran esos recuentos. | `GET /api/dsh-gpsm` |
| Interfaz en 9 idiomas | Traduce títulos, resúmenes, chips y encabezados de 17 roles integrados (`gpsm` y 16 roles de flujo). | `ROLE_TITLE`, `ROLE_SUMMARY` |

Solo lee los archivos de guía. Escribe archivos únicamente cuando escribes `/gpsm-setup instalar` o apruebas `gpsm_setup` en la ventana de aprobación, y nunca toca archivos que ya existen.

## Limitaciones

- **Cantidad y tamaño**: Los nombres y resúmenes integrados en 9 idiomas cubren 17 roles (incluido el índice `gpsm`). Cualquier guía `gpsm-*` adicional usa el título y resumen de su archivo.
- **Límites de llamadas**: Sin APIs externas. El menú y el cuerpo solo leen archivos locales vía `GET /api/dsh-gpsm` (refresco automático al enfocar la ventana limitado a 5 segundos). Solo `/gpsm-setup instalar` descarga repositorios de GitHub con `git`, una vez por paquete.
- **Inicio de sesión y permisos**: Sin cuenta ni claves de API. El menú solo requiere permiso de lectura en tu carpeta personal; la instalación requiere el ejecutable `git` y permiso de escritura en `~/.agents/sources` y `~/.dsh/skills`. `gpsm_setup`, cuando lo llama la IA, siempre abre una ventana de aprobación sin importar tus ajustes de permisos.
- **Actualidad de los datos**: Vuelve a leer el disco con `cache-control: no-store` al abrir el menú, al enfocar (cada 5 s) y al enviar, reflejando ediciones sin reiniciar DSH.
- **Funciones no disponibles**: No ejecuta el código de las habilidades descargadas. Los pasos que necesitan las herramientas `bin/` o el navegador (`browse`) de gstack requieren aparte la instalación oficial de gstack (`./setup`, necesita bun). No actualiza las fuentes descargadas a versiones nuevas, y algunos flujos de `pstack` son exclusivos de Claude Code / Codex. `codex` y `claude-code` (gstack), `using-superpowers`, y `poteto-mode` y `poteto-help` (pstack) se excluyen a propósito en DSH. Los envoltorios nuevos pueden no aparecer en `/` hasta que cierres DSH con ⌘Q y lo vuelvas a abrir. Tener archivos iguales en `~/.dsh/skills/gpsm*.md` duplica filas en `/`. Exclusivo de Web GUI (no visible en `headless`/CLI).
- **Estado del servicio**: Depende de `inputTriggers`, `uiConversation.userText` y `conversation.user.text.node`; si cambian los paquetes externos, hay que ajustar también las guías. La instalación necesita acceso a GitHub (`garrytan/gstack`, `obra/superpowers`, `backnotprop/pstack`, `mattpocock/skills`), y los commits fijos cambian cuando sube la versión de este complemento.
- **Coste**: Complemento gratuito; la guía completa expandida consume tokens de entrada en tu proveedor LLM.
- **Privacidad y almacenamiento**: No envía nada al exterior. Al instalar, descarga las fuentes en `~/.agents/sources/<autor>/<repositorio>` (o en `~/.dsh/dsh-gpsm/sources` si ya hay otra carpeta ahí) y crea envoltorios en `~/.dsh/skills/<paquete>-<nombre>.md`. Descargar los cuatro paquetes ocupa unos 150MB. Al enviar, la guía y tu texto se envían al proveedor LLM activo.
- **Región e idioma**: Sin restricciones. Los 17 roles integrados soportan los 9 idiomas de DSH, mientras que el cuerpo de `SKILL.md` y roles propios mantienen el idioma del archivo en disco.
- **Red**: El menú y los chips funcionan sin conexión. Enviar el mensaje para recibir recomendaciones requiere conexión con tu proveedor LLM, y descargar las fuentes con `/gpsm-setup instalar` requiere conexión con GitHub (normalmente unas decenas de segundos).

## Desactivar y desinstalar

- Desactivar: apaga la tarjeta en Complementos de DSH.
- Desinstalar: `./install.sh --remove` o **Eliminar**. Los archivos creados al instalar se conservan: borra en `~/.dsh/skills` los archivos marcados con `@dsh-korean/commands-gpsm` bajo la primera línea y la carpeta `~/.dsh/dsh-gpsm`. Los paquetes descargados en `~/.agents/sources` pueden usarlos otras herramientas, así que compruébalo antes de borrarlos.
