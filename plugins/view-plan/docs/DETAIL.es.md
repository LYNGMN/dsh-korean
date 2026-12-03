# Vista de plan

Añade la pestaña **Plan** a las vistas de conversación de DSH Desktop y un chip de progreso en la cabecera para ver la lista de tareas y los documentos de `/plan` en una sola pantalla. Solo lee eventos locales de sesión de DSH, sin cuenta ni claves.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Vista de plan** en Complementos de DSH.
2. Abre una conversación y elige la pestaña **Plan** en la barra superior o en el menú **…**.
3. Cuando haya tareas, verás el chip `2/4` arriba a la derecha; púlsalo para abrir el resumen rápido.
4. Si la sesión se detiene con tareas pendientes, pulsa **Continuar** (si tienes un borrador en el compositor, solo añade el texto sin enviarlo ni borrarlo).
5. En cada tarjeta de plan enviado tienes **Ver en chat**, **Copiar todo** y **Descargar**.

## Funciones

| Acción | Detalle | Herramientas |
|---|---|---|
| Seguimiento de tareas | Barra de progreso, tiempo transcurrido, horas de inicio/fin y **Ver en flujo de ejecución**. Mantiene la lista entre turnos y agrupa turnos previos en **Tareas anteriores**. | Pestaña **Plan** → **Tareas** / **Tareas anteriores** |
| Chip de progreso | Muestra `hechas/total` y punto de pausa en la cabecera; abre una ventana emergente. | Chip de cabecera |
| Continuar | Reanuda tareas pendientes (nombra hasta 5) tras pausa o error. | Botón **Continuar** |
| Planes enviados | Muestra planes de `/plan` (`exit_plan_mode`) del más reciente al más antiguo y marca pasos coincidentes con las tareas. | Pestaña **Plan** → **Planes enviados** |
| Ir, copiar, descargar | Salta al mensaje en Chat, copia Markdown o descarga `.md` UTF-8. | **Ver en chat** / **Copiar todo** / **Descargar** |
| Navegación rápida | Muestra botones flotantes arriba/abajo cuando el desplazamiento supera 160px, siguiendo `dsh-markdown:options`. | Botones flotantes |

No modifica archivos del proyecto ni el historial; solo escribe en el compositor, portapapeles o descargas al pulsar los botones correspondientes.

## Limitaciones

- **Cantidad y tamaño**: **Continuar** nombra hasta 5 tareas pendientes y resume el resto como `+N más`. El nombre base del `.md` descargado se recorta a 60 caracteres (`plan.md` por defecto).
- **Límites de llamadas**: No aplica. Sin servicios externos; solo escucha eventos de sesión de DSH.
- **Inicio de sesión y permisos**: No aplica. Sin cuenta ni claves.
- **Actualidad de los datos**: Se actualiza en vivo con `todo/write` y `exit_plan_mode`, con temporizador cada 1 segundo mientras hay tareas activas.
- **Funciones no disponibles**: **Continuar** se oculta en subagentes o mientras el agente está activo/enviando. Las marcas automáticas requieren líneas casi idénticas y no hay seguimiento sin registros `todo_write` posteriores. No permite editar el plan o las tareas directamente en la pestaña.
- **Estado del servicio**: Usa ranuras oficiales (`conversation.view`, `conversation.session.header.utilities`) y lee eventos `todo/write`, `exit_plan_mode` y `dsh-markdown:options`; revalidar tras actualizar DSH.
- **Coste**: Gratuito.
- **Privacidad y almacenamiento**: No envía datos fuera ni crea carpeta propia. Lee `dsh-markdown:options` en `localStorage` y solo guarda `.md` al pulsar **Descargar**.
- **Región e idioma**: Sin restricciones. Etiquetas, horas y mensajes siguen el idioma activo de DSH (9 idiomas).
- **Red**: Ver, copiar y descargar funcionan sin conexión; enviar **Continuar** requiere la conexión normal del chat.

## Desactivar y desinstalar

- Desactivar: apaga la tarjeta en Complementos; las conversaciones y planes siguen intactos.
- Desinstalar: `./install.sh --remove` o **Eliminar**; no deja carpetas de datos.
