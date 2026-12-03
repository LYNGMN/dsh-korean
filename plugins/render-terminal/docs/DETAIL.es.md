# Bloques de terminal

Muestra los bloques de comandos shell (`bash`, `sh`, `zsh`, `shell`, `fish`, `console`, `terminal`) en el chat de DSH como ventanas oscuras de terminal, abre la terminal derecha para ejecutarlos con un clic y muestra la salida en vivo debajo de la tarjeta.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Bloques de terminal** en Complementos de DSH.
2. Cuando aparezca un bloque shell en una respuesta, revisa el comando y pulsa el botón azul Reproducir (`▶`) arriba a la derecha.
3. Se abrirá la pestaña de terminal a la derecha ejecutando el comando y verás el progreso y tiempo transcurrido (`En ejecución · Ns`) en **Salida** bajo la tarjeta.
4. Pulsa Detener (`■`) para enviar `Ctrl+C`. Si el bloque tiene huecos (`<name>`, `YOUR_API_KEY`, etc.), solo se inserta sin pulsar Enter (`Esperando Enter`) para que lo edites antes en la terminal.

Ejemplos de uso:

- Ejecutar comandos `bash` o `zsh` de una o varias líneas en orden con un clic
- Desplegar bloques de más de 14 líneas (`Mostrar todo`), ajustar líneas largas o copiar el comando limpio
- Copiar la salida, contraer a un resumen de 2 líneas o ir a la terminal desde **Salida**

## Funciones

| Acción | Detalle | Herramientas y controles |
|---|---|---|
| Tarjeta de terminal | Dibuja bloques `bash`, `sh`, `zsh`, `shell`, `fish`, `console`, `terminal` con prefijo `$` (pliega más de 14 líneas). | Slot `conversation.chat.markdown.fence` |
| Ejecución encadenada | Quita comentarios `#` y líneas vacías, une con `&&` y se detiene si un paso falla. | Botón Reproducir (`▶`) (`webTerminals`, `sidebarRight`) |
| Pantalla de salida en vivo | Renderiza salida con colores ANSI y URLs clicables, contador de líneas, copia, resumen de 2 líneas e `Ir al final`. | Panel **Salida** |
| Protección de marcadores | Detecta `<name>`, `YOUR_*`, `MY_*`, `REPLACE_ME`, `CHANGE_ME`, `your-*`, `=...` e inserta sin ejecutar (`Esperando Enter`). | **Insertar en terminal** / Detener (`■`) para borrar |
| Control de ejecución | Bloquea otros bloques mientras corre (`zsh`, `bash`, `fish`), marca **Ejecutado** y pide confirmación al repetir. | Botón Detener (`■`) / Confirmación |
| Pegado de bloques complejos | Envía bloques `if`/`for` y here-doc (`<<EOF`) por pegado entre corchetes en `zsh` y `fish`; en otros shells los copia al portapapeles. | Bracketed paste / Copia |

Los comandos solo se envían a tu terminal local de DSH cuando haces clic en el botón.

## Limitaciones

- **Cantidad y tamaño**: Bloques de más de 14 líneas se pliegan (`FOLD_THRESHOLD: 14`). El búfer de salida guarda hasta 400 líneas y 4.096 columnas (`MAX_COLS`), recortando las más antiguas.
- **Límites de llamadas**: No aplica. Sin llamadas externas; usa solo servicios locales de terminal DSH.
- **Inicio de sesión y permisos**: No requiere cuenta ni claves, pero ejecuta comandos localmente con los permisos de tu usuario de terminal.
- **Actualidad de los datos**: No aplica. Muestra la salida en vivo; el estado **Ejecutado** vive en memoria y se reinicia al cerrar DSH.
- **Funciones no disponibles**: Otros lenguajes (Python, JSON) y scripts `#!` no muestran botón de ejecución. Los ganchos de fin solo funcionan en `zsh`, `bash` y `fish` (otros shells no tienen botón Detener ni bloqueo simultáneo). El pegado automático de `if`/`for`/here-doc solo funciona en `zsh` y `fish`; otros shells copian al portapapeles. Programas TUI a pantalla completa deben verse en la terminal derecha. Si otra ventana o móvil ocupa la entrada, el comando se copia.
- **Estado del servicio**: Depende de `conversation.chat.markdown.fence`, `sidebarRight`, `webTerminals` y un marcador ligero inyectado una vez en pestañas abiertas por el complemento (`zsh`, `bash`, `fish`); revalidar tras actualizar DSH.
- **Coste**: Gratuito.
- **Privacidad y almacenamiento**: No envía ni guarda nada fuera. Elimina caracteres de control salvo `\n` y `\t` para evitar inyección de secuencias de escape.
- **Región e idioma**: Sin restricciones. Textos, estados y avisos admiten los 9 idiomas de DSH.
- **Red**: No requiere internet (salvo que el comando ejecutado la utilice).

## Desactivar y desinstalar

- Desactivar: Apaga **Bloques de terminal** en Complementos de DSH para volver al formato estándar.
- Desinstalar: Ejecuta `./install.sh --remove` o quítalo desde Complementos. No deja archivos de configuración en disco.
