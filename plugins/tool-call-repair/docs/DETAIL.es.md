# Reparación de llamadas a herramientas

Corrige llamadas a herramientas con argumentos faltantes o mal ubicados antes de ejecutarlas, indica a la IA cómo arreglar las que no puede corregir y recuerda errores repetidos para evitarlos. Funciona localmente sin cuenta, clave ni internet.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Reparación de llamadas a herramientas** en Complementos de DSH. Funciona con los valores predeterminados.
2. Cierra por completo (⌘Q) y reabre DSH para añadir las dos reglas (y las aprendidas) al prompt del sistema.
3. Chatea con normalidad. Los errores reparables (como omitir `description` en `bash`) se corrigen antes de ejecutarse; los irreparables añaden una guía al final del error.
4. Escribe `/tool-repairs` para ver el historial reciente (con icono de llave inglesa en el menú `/`).

## Reglas enviadas a la IA

| Regla | Función | Herramientas |
|---|---|---|
| Escribir campos cortos obligatorios antes que textos largos y no omitirlos | Se añade tras la guía de `bash` en el prompt del sistema. | Todas |
| `justification` no es una descripción y solo se envía con `sandbox_permissions` | Añadido en el mismo lugar. | `bash`, `run_code`, etc. |
| Mistakes made with these tools before; avoid them | Añade hasta 5 líneas al iniciar para errores repetidos 2+ veces en 14 días. | Herramientas afectadas |

## Funciones

| Acción | Detalle | Herramientas y comandos |
|---|---|---|
| Reparación previa | Rellena `description` vacío con `[auto] inicio del comando` (60 chars), quita `justification` huérfano, analiza arrays/objetos en texto JSON y elimina campos sobrantes. Nunca altera comandos, rutas ni contenidos. | Automático |
| Guías en errores | Añade campos requeridos, enviados, faltantes e inesperados con instrucciones de arreglo. | Automático |
| Aprendizaje | Registra solo nombres de herramienta y campo y convierte errores repetidos en reglas al iniciar. | Automático |
| Ver registro | Resume llamadas reparadas y fallidas por herramienta y error, reglas actuales/próximas y hábitos del modelo. | `/tool-repairs` |
| Solicitar arreglo raíz | Crea instrucciones para otra sesión o pide al agente actual corregir el problema enmascarando valores como `<value>` y `<path>`. | `/tool-repairs prompt`, `/tool-repairs fix` |
| Borrar registro | Borra el historial; las reglas aprendidas salen al reiniciar. | `/tool-repairs reset` |

Nunca ejecuta ni aprueba herramientas; solo repara argumentos y guarda un único archivo de estadísticas.

## Limitaciones

- **Cantidad y tamaño**: Guarda los últimos 2.000 eventos y 100 esqueletos de error; inserta hasta 5 reglas (`learnMaxRules`, 0–20).
- **Límites de llamadas**: No aplica. Sin llamadas externas.
- **Inicio de sesión y permisos**: No aplica. Sin cuenta ni clave.
- **Actualidad de los datos**: Las reglas aprendidas se cargan al iniciar DSH; los nuevos errores aplican en el próximo arranque. `/tool-repairs` muestra datos al momento.
- **Funciones no disponibles**: No inventa `file_path` ni `old_string` ni repara JSON rotos. Los fragmentos en streaming muestran lo emitido por el modelo hasta terminar la llamada.
- **Estado del servicio**: Usa `llm/stream` y esquemas de DSH; revalidar si DSH cambia nombres o mensajes de error.
- **Coste**: Gratuito. Añade ~60 tokens en inglés y ~10 por regla aprendida; reconstruye la caché KV en la primera petición tras cambiar ajustes.
- **Privacidad y almacenamiento**: Solo guarda nombres de herramientas, campos y esqueletos enmascarados en `~/.dsh/dsh-tool-arg-hints/stats.json` (modo `600`). Nunca guarda ni envía comandos, rutas o archivos.
- **Región e idioma**: Las respuestas de `/tool-repairs` y menús siguen el idioma de DSH; las reglas y avisos a la IA van en inglés.
- **Red**: No requiere conexión; todo ocurre en el equipo.

## Configuración

Valores por defecto en `cordis.patch.yml`:

| Clave | Por defecto | Significado |
|---|---|---|
| `enabled` | `true` | `false` desactiva el complemento. |
| `repairArgs` | `true` | Repara argumentos antes de ejecutar. |
| `promptGuide` | `true` | Inserta reglas en el prompt del sistema. |
| `errorHints` | `true` | Añade pistas a errores de argumentos. |
| `learn` | `true` | Registra errores repetidos. |
| `learnThreshold` | `2` | Repeticiones mínimas para crear regla (1–100). |
| `learnWindowDays` | `14` | Ventana en días (1–365). |
| `learnMaxRules` | `5` | Máximo de reglas aprendidas (0–20). |

## Desactivar y desinstalar

- Desactivar: apaga la tarjeta en Complementos.
- Borrar solo historial: `/tool-repairs reset`.
- Desinstalar: `./install.sh --remove` o **Eliminar**. Borra manualmente `~/.dsh/dsh-tool-arg-hints/` si deseas.
