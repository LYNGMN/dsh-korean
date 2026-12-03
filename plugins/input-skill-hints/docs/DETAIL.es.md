# Sugerencias de habilidades

Muestra pistas grises tras `/habilidad` en el cuadro de entrada y completa opciones con Tab / →, alinea las descripciones del menú con el idioma activo de DSH, sustituye el prefijo repetido "solo usuario" por una etiqueta de habilidad invocable por la IA solo cuando aplica, permite buscar por palabras clave en descripciones y añade `/skill-hints` junto con un botón de copia rápida para salidas de comandos. Solo opera sobre carpetas locales (`~/.dsh/skills`, `~/.agents/skills`) y un script local.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Sugerencias de habilidades** en Complementos de DSH.
2. Escribe `/nombre-habilidad` para ver su `argument-hint` gris (en interfaz coreana de DSH); escribe el inicio de una opción y pulsa **Tab** o **→** para autocompletarla con un espacio.
3. En el menú `/`, escribe palabras clave en coreano, 2+ consonantes iniciales coreanas o 2+ caracteres alfanuméricos ingleses para buscar también en descripciones breves.
4. Ejecuta `/skill-hints` para ver el estado o `/skill-hints sync` para sincronizar de inmediato.

## Funciones

| Acción | Detalle | Herramienta / Ruta |
|---|---|---|
| Pista gris y autocompletado | Muestra `argument-hint` tras `/habilidad` (en coreano) y completa opciones `--` y subcomandos con **Tab** / **→**. | `--dsh-composer-hint`, `paste` sintético |
| Sincronización y aviso de reinicio | Ejecuta `~/.agents/bin/dsh-sync-skills --apply` al iniciar y cambiar de idioma, mostrando aviso de reinicio si hay cambios. | `sync.js`, `/api/dsh-skill-hints` |
| Etiqueta invocable por IA | Quita el prefijo "solo usuario · " en 9 idiomas y marca habilidades accesibles a la IA (con resumen coreano en modo coreano). | `SKILL_ROW`, `skill-hints.json` |
| Búsqueda en descripciones | Busca en descripciones de `/` por palabras coreanas, Jamo en composición, 2+ iniciales o 2+ caracteres ASCII. | `installSkillSearch` |
| Comando de estado y sync | Muestra idioma, habilidades invocables, resúmenes faltantes (hasta 20 nombres) y estado de sincronización. | `/skill-hints`, `/skill-hints sync` |
| Copiar salida de comando | Añade un botón fijo **Copiar** en cuadros expandidos de salida de comandos `/` (excluye vistas previas de archivo). | `installCommandCopy` |

Solo escribe archivos al ejecutar `~/.agents/bin/dsh-sync-skills --apply` sobre `~/.dsh/skills/*.md`; los `SKILL.md` originales y las descripciones que lee la IA no se modifican.

## Limitaciones

- **Cantidad y tamaño**: El host cachea habilidades `2.000 ms`; la caché de búsqueda del cliente admite hasta `2.000` entradas. `/skill-hints` lista hasta `20` nombres sin resumen. El script expira a los `30 s` (`30.000 ms`) y la recarga al enfocar ventana se limita a cada `5 s` (`5.000 ms`).
- **Límites de llamadas**: No aplica. Sin llamadas externas; solo lee archivos locales y `/api/dsh-skill-hints`.
- **Inicio de sesión y permisos**: No requiere cuenta ni claves. La sincronización requiere que `~/.agents/bin/dsh-sync-skills` exista y sea ejecutable (`X_OK`).
- **Actualidad de los datos**: Las pistas reflejan archivos locales con un máximo de 2 s de desfase; tras reescribir envoltorios es necesario cerrar por completo DSH (`⌘Q`) y reabrirlo para ver las nuevas descripciones en `/`.
- **Funciones no disponibles**: Las pistas grises (`hintsFor`) y resúmenes coreanos (`labelsFor`) solo se muestran con DSH en coreano (`ko`). El autocompletado solo rellena opciones/subcomandos en minúsculas inglesas dentro de `[…]` (nunca marcadores de posición) y deja pasar **Tab** / **→** si el menú está abierto, el IME está componiendo o el cursor no está al final. Omite sincronización automática si falta `dsh-sync-skills`.
- **Estado del servicio**: Depende de los envoltorios `~/.dsh/skills/*.md` y de los selectores DOM de DSH (`dsh-slash-option-skill-*`, `--dsh-composer-hint`); actualizaciones de DSH pueden requerir ajustes.
- **Coste**: Gratuito.
- **Privacidad y almacenamiento**: No envía nada fuera. Lee localmente `~/.dsh/skills`, `~/.agents/skills` y `~/.agents/skill-hints.json`; el cierre del aviso se guarda solo en `sessionStorage` (`dsh-skill-hints:restart-dismissed`).
- **Región e idioma**: Sin restricciones regionales. `/skill-hints`, aviso de reinicio, botón de copia y etiqueta IA soportan los 9 idiomas de DSH; las pistas de entrada y resúmenes coreanos son solo para el idioma coreano.
- **Red**: No requiere internet. Funciona sin conexión.

## Ajustes y rutas

- Ruta host: `GET /api/dsh-skill-hints` (`locale`, `hints`, `labels`, `aiAlso`, `restart`)
- Rutas leídas: `~/.dsh/skills`, `~/.agents/skills`, `~/.agents/skill-hints.json`, `~/.agents/bin/dsh-sync-skills`

## Desactivar y desinstalar

- Desactivar: apaga **Sugerencias de habilidades** en Complementos para quitar pistas, avisos y botones de copia y restaurar las etiquetas nativas.
- Desinstalar: `./install.sh --remove` o desde Complementos.
