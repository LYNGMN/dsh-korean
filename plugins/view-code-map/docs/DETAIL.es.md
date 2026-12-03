# Mapa de código

Añade la pestaña **Mapa de código** a las conversaciones de DSH Desktop con resumen del proyecto, impacto tras cambios, notas locales del repositorio y 6 herramientas nativas para la IA. Funciona localmente mediante `codebase-memory-mcp` sin claves API adicionales.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Descarga el binario [Codebase Memory v0.12.1](https://github.com/DeusData/codebase-memory-mcp/releases/tag/v0.12.1) para tu sistema y colócalo en una ruta accesible por DSH (`/opt/homebrew/bin`, `/usr/local/bin`, `~/.local/bin`, etc.) o indica la ruta absoluta en la opción `executable`.
2. Activa **Mapa de código** en Complementos de DSH.
3. Abre una conversación en un repositorio Git y ve a **Mapa de código** (o desde el menú **…**). Los repositorios con hasta 5.000 archivos rastreados se activan solos; los mayores muestran **Activar en este repositorio**.
4. Al pedir cambios de código, adjunta ubicaciones y notas relevantes para la IA; al terminar, revisa **Puntos para revisar juntos** y pulsa **Pedir revisión** para insertar una solicitud en el compositor sin enviarla.
5. Despliega **Buscar directamente · Referencias de IA** para buscar símbolos, ver **Llamadores** o **Esquema**, y guarda notas en **Memoria y precauciones del proyecto**.

## Herramientas para la IA

6 herramientas registradas para el agente de DSH:

| Uso | Acción | Herramienta |
|---|---|---|
| Buscar símbolos/archivos | Busca funciones, rutas o palabras clave en el mapa (1–12 resultados, por defecto 8). | `code_find` |
| Esquema de archivo | Lista declaraciones y rangos de líneas (hasta 60 símbolos) sin leer todo el archivo. | `code_outline` |
| Fragmento acotado | Lee solo el bloque de un símbolo por `qualified_name` (10–160 líneas, defecto 120). | `code_snippet` |
| Traza de llamadas | Rastrea llamadores (`inbound`), llamados (`outbound`) o ambos en 1–3 saltos. | `code_trace` |
| Recordar resumen y notas | Recupera áreas, archivos centrales y notas locales guardadas. | `code_recall` |
| Guardar nota local | Guarda `decision`, `caution` o `fact` solo cuando el usuario lo pide o confirma. | `code_remember` |

## Funciones

| Acción | Detalle | Herramientas |
|---|---|---|
| Resumen del proyecto | Resume `README.md` (máx. 220 car.), áreas clave, archivos centrales (hasta 6) y **Esquema** integrado. | **Resumen del proyecto** |
| Impacto y petición | Compara el árbol de trabajo antes/después de la petición y redacta una comprobación conservando tu borrador y adjuntos. | **Puntos para revisar juntos** / **Todos los cambios desde el último commit** |
| Abrir en barra lateral | Al pulsar un archivo se abre en la barra lateral derecha de DSH (en su línea si está disponible). | Clic en archivo |
| Memoria del proyecto | Guarda, recuerda y elimina notas locales de `Precaución`, `Decisión` y `Hecho` por repositorio. | **Memoria del proyecto** / `code_remember` |
| Cobertura no leída | Separa código sin mapear, archivos parciales (salta a la línea de error), ilegibles (hasta 12 cada uno), formatos desconocidos (top 5) y archivos no de código. | **Cobertura sin leer** |
| Ayuda automática a la IA | Adjunta hasta 3 ubicaciones y 3 notas en peticiones de código y añade definiciones/avisos/llamadores a resultados de `bash`/`grep`, `read` y `edit`/`write`. | `agent/pre-step`, `tools/post-execute` |

Nunca modifica el código fuente del proyecto; solo escribe en `~/.dsh/dsh-code-map/` e inserta borradores al pulsar el botón.

## Limitaciones

- **Cantidad y tamaño**: Autoactivación hasta 5.000 archivos rastreados (`MAX_SURVEY_FILES`); por encima requiere activación manual. La instantánea por petición rastrea hasta 256 rutas y 16 MiB; el impacto muestra hasta 8 archivos y 8 llamadores (12 archivos y 8 impactos frente a HEAD). Las pistas adjuntan hasta 3 ubicaciones y 3 notas; las notas de herramientas hasta 5 definiciones / 1.400 car.; la memoria guarda hasta 60 notas por repo (400 car., 8 archivos cada una); las listas no leídas muestran hasta 12 archivos y `code_snippet` de 10 a 160 líneas (6.000 car.).
- **Límites de llamadas**: No aplica (sin API externa de pago). El indexado expira a 120s y las consultas a 6s; las pistas de prompt a 950ms, notas de búsqueda/lectura a 300ms e impacto tras edición a 600ms para no frenar al agente.
- **Inicio de sesión y permisos**: Sin cuenta ni claves API extra. Requiere el binario `codebase-memory-mcp` en PATH o configurado en `executable`, además de permisos de lectura local.
- **Actualidad de los datos**: Reindexa automáticamente al finalizar turnos que cambian archivos (omite turnos sin cambios antes de 10 minutos). La vista sondea cada 8s (o 2.2s al indexar) y tiene **Actualizar mapa**.
- **Funciones no disponibles**: No funciona fuera de repositorios Git. Peticiones simultáneas en el mismo árbol o cambios de carpeta anulan el impacto de esa petición. Archivos fuera del mapa y llamadas dinámicas en ejecución faltan en **Llamadores**. **Pedir revisión** no envía automáticamente. La memoria rechaza secretos y tokens.
- **Estado del servicio**: Depende de `codebase-memory-mcp` (v0.12.1) y los hooks/ranuras de DSH (`agent/pre-step`, `tools/post-execute`, `conversation.view`, `sidebarRight`).
- **Coste**: Gratuito. Indexación y memoria corren en local sin claves de pago (las ubicaciones y notas referenciadas sí entran en la petición al modelo de DSH).
- **Privacidad y almacenamiento**: Caché (`engine/`), ajustes (`workspaces/`), notas (`memories/`), config `.gs` (`engine/xdg-config/`) y métricas (`metrics.ndjson`, se detiene al superar 1 MiB, sin código ni prompts) residen en `~/.dsh/dsh-code-map/` (o `$DSH_HOME/dsh-code-map/`).
- **Región e idioma**: Sin restricciones. La interfaz sigue el idioma de DSH (9 idiomas), con glosario coreano-inglés (máx. 10 términos); la búsqueda del motor es en inglés y las salidas de herramientas de IA van en inglés.
- **Red**: Indexar, buscar y recordar funcionan sin conexión; solo hace falta internet para descargar `codebase-memory-mcp` y chatear con el modelo de DSH.

## Configuración y conexión

| Clave | Valor por defecto | Significado |
|---|---|---|
| `executable` | `codebase-memory-mcp` | Ruta absoluta al ejecutable `codebase-memory-mcp` |

Carpeta de datos: `~/.dsh/dsh-code-map/` (o `$DSH_HOME/dsh-code-map/`); ruta local: `/api/dsh-code-map`.

## Desactivar y desinstalar

- Desactivar: pulsa **Desactivar mapa en este repo** abajo en la pestaña o apaga la tarjeta en Complementos; índice y notas locales se conservan.
- Desinstalar: `./install.sh --remove` o **Eliminar**; borra `~/.dsh/dsh-code-map/` manualmente si ya no lo necesitas.
