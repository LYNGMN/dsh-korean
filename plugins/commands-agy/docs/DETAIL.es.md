# Comandos Antigravity

Incorpora nueve comandos slash de Google Antigravity CLI 1.5.21 en el menú `/` de la interfaz web de DeepSeek Harness (DSH) bajo el prefijo `/agy-*`. Utiliza directivas integradas (`prompts.js`) y la ruta local `POST /api/dsh-agy-commands/prepare`, sin requerir cuenta ni CLI de Antigravity.

No es un complemento oficial de Antigravity ni de DeepSeek.

## Cómo usar

1. Activa **Comandos Antigravity** en Complementos de DSH.
2. Escribe `/` en el cuadro de texto y elige una fila del grupo **Antigravity**, o pulsa Espacio tras `/agy` para expandir `/agy-` y filtrar por subcomando o palabra clave.
3. También puedes escribir `/agy <subcomando> <tarea>` o `/agy-boost <tarea>` y pulsar Intro directamente.
4. `/agy-plan` y `/agy-goal` se ejecutan mediante los comandos integrados `/plan` y `/goal` con la directiva añadida; los otros siete envían el mensaje con la directiva a la cola de la sesión (`session.prompt(..., 'queue')`).

Ejemplos:

- `/agy-grill-me Definir el diseño de inicio de sesión OAuth`
- `/agy-plan Refactorizar el módulo de facturación`
- `/agy-boost Corregir condición de carrera en la cola`
- `/agy-review-agent`

## Funciones

| Acción | Detalle | Comando |
|---|---|---|
| Plan | Inicia `/plan` con las pautas de investigación, plan aprobado, verificación y resumen (`off` o vacío usa `/plan` normal). | `/agy-plan [off\|mensaje]` |
| Objetivo | Inicia `/goal` con la directiva de ejecución continua hasta completar (`pause`, `resume`, `clear` mantienen el comportamiento base). | `/agy-goal [<objetivo>\|clear\|edit <objetivo>\|pause\|resume]` |
| Entrevista | Realiza preguntas una a una con respuesta recomendada hasta alinear requisitos (`ask_user_question`). | `/agy-grill-me [tarea]` |
| Impulso | Elige entre ejecución directa o delegación multiagente (`subagent`) con verificación iterativa. | `/agy-boost <tarea>` |
| Equipo | Realiza una entrevista previa y coordina el flujo general (`SPEC.md`, hitos y puertas de prueba/revisión; admite `[skip-interview]`). | `/agy-teamwork [tarea]` |
| Aprender | Propone mejoras a reglas (`AGENTS.md`) o habilidades (`~/.dsh/skills`) tras correcciones y las aplica si apruebas. | `/agy-learn [qué guardar]` |
| Depurar | Añade la línea de solicitud de depuración al mensaje enviado. | `/agy-debug [problema]` |
| Revisión | Lanza un `subagent` de solo lectura que reporta hallazgos `P1`–`P3` y veredicto (experimental). | `/agy-review-agent [objetivo]` |
| Agente profundo | Delega la tarea en un `subagent` orientado a verificación con evidencia directa (experimental). | `/agy-deepagent <tarea>` |

El complemento no escribe archivos ni realiza llamadas externas; solo prepara el comando `/plan`/`/goal` o el mensaje en cola.

## Limitaciones

- **Cantidad y tamaño**: El argumento (`args`) admite hasta 40.000 caracteres (`MAX_ARGS = 40000`), devolviendo `400 bad-request` si se supera. `/agy-teamwork` añade unos 54.000 caracteres (~14.000 tokens). DSH ejecuta un solo comando por línea.
- **Límites de llamadas**: Sin límite propio del complemento, pero `/agy-boost`, `/agy-teamwork`, `/agy-review-agent` y `/agy-deepagent` ejecutan subagentes y múltiples turnos sujetos a los límites del proveedor LLM.
- **Inicio de sesión y permisos**: No necesita cuenta ni CLI de Antigravity. `/agy-plan` y `/agy-goal` requieren que el preajuste de sesión incluya `/plan` y `/goal` (incluidos en `standard`).
- **Actualidad de los datos**: Directivas integradas de forma estática desde Google Antigravity CLI 1.5.21 en `prompts.js`.
- **Funciones no disponibles**: Solo disponible en el menú `/` de la **Web GUI** (no en modo `headless`/CLI). Excluye comandos sin texto guía (`/schedule`, `/browser`, navegador por coordenadas, control macOS, `/compact`, `/swarm`). Por profundidad 1 de subagentes en DSH, el chat principal actúa como coordinador. `/agy-teamwork` solo cubre la ruta General (`teamwork_orchestrator`), sin soporte para revisión documental, Lean 4, matemáticas ni optimización. Solo `/agy-plan` y `/agy-goal` admiten adjuntos.
- **Estado del servicio**: `/agy-review-agent` y `/agy-deepagent` son experimentales. Depende de `inputTriggers` y de `/plan`/`/goal` en DSH; revalidar tras actualizaciones.
- **Coste**: Complemento gratuito; los comandos multiagente consumen más tokens en tu proveedor LLM.
- **Privacidad y almacenamiento**: `index.js` no lee ni escribe en disco ni guarda datos. `/agy-teamwork` indica `~/.dsh/scratch/teamwork/<run_id>/.agents/teamwork/` como ruta temporal durante la ejecución, y los mensajes preparados se envían al proveedor LLM activo.
- **Región e idioma**: Sin restricciones. Los títulos, descripciones y errores siguen los 9 idiomas de DSH, mientras que el texto de las directivas enviadas a la IA se mantiene en el inglés original de Antigravity.
- **Red**: El menú y `POST /api/dsh-agy-commands/prepare` son locales; recibir respuestas de la IA requiere conexión con tu proveedor LLM.

## Desactivar y desinstalar

- Desactivar: apaga la tarjeta en Complementos de DSH.
- Desinstalar: `./install.sh --remove` o **Eliminar**; no deja carpeta de datos.
