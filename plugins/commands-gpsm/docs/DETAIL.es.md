# Comandos GPSM

Permite elegir habilidades de los paquetes `gstack`, `pstack`, `superpowers` y `matt` según tu rol de desarrollo en DeepSeek Harness (DSH). Lee `~/.agents/skills/gpsm/*/SKILL.md` y `~/.agents/skill-hints.json` para mostrar el grupo **GPSM** en el menú `/` y expandir la guía seleccionada al enviar.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Comandos GPSM** en Complementos de DSH (requiere guías en `~/.agents/skills/gpsm/*/SKILL.md`).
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
| Interfaz en 9 idiomas | Traduce títulos, resúmenes, chips y encabezados de 17 roles integrados (`gpsm` y 16 roles de flujo). | `ROLE_TITLE`, `ROLE_SUMMARY` |

Solo lee archivos locales de guía y expande el chip al enviar; no modifica archivos en disco.

## Limitaciones

- **Cantidad y tamaño**: Los nombres y resúmenes integrados en 9 idiomas cubren 17 roles (incluido el índice `gpsm`). Cualquier guía `gpsm-*` adicional usa el título y resumen de su archivo.
- **Límites de llamadas**: No aplica. Sin APIs externas; lee archivos locales vía `GET /api/dsh-gpsm` (refresco automático al enfocar la ventana limitado a 5 segundos).
- **Inicio de sesión y permisos**: Sin cuenta ni claves; solo requiere permiso de lectura en `~/.agents/skills/gpsm` y `~/.agents/skill-hints.json`.
- **Actualidad de los datos**: Vuelve a leer el disco con `cache-control: no-store` al abrir el menú, al enfocar (cada 5 s) y al enviar, reflejando ediciones sin reiniciar DSH.
- **Funciones no disponibles**: Si `~/.agents/skills/gpsm` falta o está vacío, el grupo GPSM no aparece en `/`. Solo entrega guías para recomendar habilidades; no instala ni ejecuta por sí mismo `gstack`, `pstack`, `superpowers` o `matt` (algunos flujos de `pstack` son exclusivos de Claude Code / Codex). Tener archivos iguales en `~/.dsh/skills/gpsm*.md` duplica filas en `/`. Exclusivo de Web GUI (no visible en `headless`/CLI).
- **Estado del servicio**: Depende de `inputTriggers`, `uiConversation.userText` y `conversation.user.text.node`; actualiza tus `SKILL.md` si cambian los paquetes externos.
- **Coste**: Complemento gratuito; la guía completa expandida consume tokens de entrada en tu proveedor LLM.
- **Privacidad y almacenamiento**: No guarda datos ni envía nada por sí mismo; solo lee `~/.agents/skills/gpsm/*/SKILL.md` y `~/.agents/skill-hints.json`. Al enviar, la guía y tu texto se envían al proveedor LLM activo.
- **Región e idioma**: Sin restricciones. Los 17 roles integrados soportan los 9 idiomas de DSH, mientras que el cuerpo de `SKILL.md` y roles propios mantienen el idioma del archivo en disco.
- **Red**: El menú y los chips funcionan sin conexión; enviar el mensaje para recibir recomendaciones requiere conexión con tu proveedor LLM.

## Desactivar y desinstalar

- Desactivar: apaga la tarjeta en Complementos de DSH.
- Desinstalar: `./install.sh --remove` o **Eliminar**; no borra tus archivos en `~/.agents/skills/gpsm`.
