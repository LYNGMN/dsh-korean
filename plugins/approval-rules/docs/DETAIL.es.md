# Reglas de aprobación

Reduce los avisos repetidos de aprobación antes de ejecutar herramientas en DSH, manteniendo permitidos los comandos aprobados y dejando pasar comprobaciones de solo lectura sin preguntar. Solo opera sobre los hooks locales de DSH y un archivo local de reglas, sin cuenta ni claves.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Reglas de aprobación** en la página de Complementos de DSH.
2. Las consultas de solo lectura (`git status`, `git diff`, `gh pr view`, `gh api` GET, etc.) pasan automáticamente sin preguntar.
3. Cuando aparezca una tarjeta de aprobación `bash`, revisa el prefijo indicado encima del botón y pulsa **Permitir siempre** para aprobar esa llamada y guardar la regla.
4. Gestiona reglas en cualquier momento con `/allow` (visible en el menú `/` como **Reglas de aprobación**).
5. Si lo deseas, cambia el modo de acceso a **Vibe Coding** (`/permission vibe-coding`) o **Solo riesgos** (`/permission ask-risky`).

Comandos frecuentes:

- `/allow` — Ver reglas guardadas y hasta 10 llamadas recientes
- `/allow last` — Guardar el último comando aprobado para todas las carpetas
- `/allow last here` — Guardar el último comando aprobado solo para su carpeta
- `/allow add npm test` — Añadir una regla manualmente
- `/allow remove 1` — Eliminar la regla 1
- `/allow off` / `/allow on` — Pausar o reanudar las reglas y el preajuste de solo lectura

## Funciones

| Acción | Detalle | Herramientas |
|---|---|---|
| Preajuste de solo lectura | Permite sin preguntar comandos `git` de lectura, consultas `gh`, `gh api` GET y `curl` GET HTTPS hacia `curlHosts` (por defecto `api.github.com`). | `readOnlyPreset: true` |
| Reglas persistentes | Guarda prefijos de comandos mediante **Permitir siempre** o `/allow last` / `/allow add`. | Botón **Permitir siempre**, `/allow` |
| Modo Vibe Coding | Ejecuta sin preguntar edición en el proyecto, instalaciones, limpieza segura de cachés (`dist`, `.next`, `build`, `coverage`, `node_modules/.cache`, etc.), `chmod +x`/`755` relativo, escrituras heredoc relativas y MCP de solo lectura; pregunta solo en cambios externos, comandos peligrosos, secretos o MCP de escritura. | **Vibe Coding** (`/permission vibe-coding`) |
| Modo Solo riesgos | Acceso completo sin revisión automática por modelo, preguntando solo en la lista sensible y MCP protegidos. | **Solo riesgos** (`/permission ask-risky`) |
| Carpetas de habilidades | Permite escritura en `~/.gstack`, `~/.impeccable`, `~/.agents`, `~/.dsh/skills` y destinos enlazados, y lectura en carpetas de plugins/skills. | `skillFolders`, `skillReadPreset` |
| Protección MCP | Permite servidores MCP instalados (`allowInstalledMcp`) o en `trustedMcpServers` y consulta los no listados según `guardMcpTools`. | `guardMcpTools`, `allowInstalledMcp` |
| Textos localizados | Traduce avisos de denegación automática y escalado de permisos a los 9 idiomas de DSH. | Automático |

Solo guarda reglas y estado de pausa en `~/.dsh/dsh-approval-rules/rules.json`. Nunca aprueba automáticamente comandos de la lista de preguntar siempre (con `allowDangerRules: false`) ni rechaza llamadas por su cuenta.

## Limitaciones

- **Cantidad y tamaño**: Cada regla admite hasta 8 palabras de prefijo (120 caracteres por palabra). Recuerda hasta 300 llamadas pendientes (`MAX_CALLS`) y muestra hasta 10 recientes (`MAX_RECENT`) en `/allow`.
- **Límites de llamadas**: No aplica. Sin servicios externos; solo evalúa hooks locales y reglas en disco (caché de carpetas de skills de 15 s y de MCP de 10 s).
- **Inicio de sesión y permisos**: Sin cuenta ni claves. El archivo de reglas usa permisos solo para el propietario (carpeta `0700`, archivo `0600`). No funciona en perfiles `headless`.
- **Actualidad de los datos**: Los cambios con `/allow` son inmediatos; las carpetas de skills y servidores MCP se actualizan cada 15 s y 10 s.
- **Funciones no disponibles**: Sintaxis no divisible (`$(...)`, comillas invertidas, redirecciones `>`, `&`, `<`, subshells), ejecución indirecta (`bash -c`, `node -e`, `python3 -c`, `eval`, `xargs`, `env`) y borrados, push a rama principal, fusiones, despliegues, secretos o escrituras externas siempre preguntan. En comandos encadenados todas las partes deben coincidir. **Permitir siempre** solo aparece en tarjetas `bash`. Los preajustes elegidos antes de abrir la sesión pueden requerir seleccionarse de nuevo dentro de la sesión.
- **Estado del servicio**: Depende de ranuras internas de DSH y de sobrescribir `presets` en `cordis.patch.yml`; revalidar tras actualizar DSH.
- **Coste**: Gratuito. Sin APIs de pago ni coste de tokens de revisión automática en **Vibe Coding** o **Solo riesgos**.
- **Privacidad y almacenamiento**: No envía datos fuera. Las reglas se guardan en `~/.dsh/dsh-approval-rules/rules.json` (o `$DSH_HOME/dsh-approval-rules/rules.json`) y la caché del icono en `localStorage` (`dsh-approval-rules:shield`).
- **Región e idioma**: Sin restricciones. `/allow`, tarjetas y modos siguen los 9 idiomas de DSH.
- **Red**: No requiere internet. Funciona sin conexión.

## Desactivar y desinstalar

- Desactivar: apaga la tarjeta en Complementos o ejecuta `/allow off`.
- Desinstalar: `./install.sh --remove` o **Eliminar**; puedes borrar `~/.dsh/dsh-approval-rules/rules.json` manualmente.
