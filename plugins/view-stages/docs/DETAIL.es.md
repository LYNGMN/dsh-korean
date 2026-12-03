# Etapas de trabajo

Añade la pestaña **Etapas** a las conversaciones de DSH Desktop y un chip de 6 puntos en la cabecera para mostrar en qué punto del flujo Git está la sesión (desde crear la rama hasta desplegar) y qué requiere tu aprobación a continuación. También incluye la habilidad `git-message-writing` para redactar y comprobar mensajes de commit y PR.

No es un complemento oficial de Git ni de DeepSeek.

## Cómo usar

1. Activa **Etapas de trabajo** en Complementos de DSH.
2. Abre una conversación en un repositorio Git (o una carpeta padre con varios repositorios) y elige la pestaña **Etapas** (o en el menú **…**).
3. Consulta la tarjeta superior **Actual** para ver la etapa, los commits/archivos salientes y el siguiente paso, o pulsa el chip de la cabecera.
4. En etapas de aprobación (Compartir, Fusionar, Desplegar) aparece la insignia **Aprobación necesaria**. Pulsa **Insertar en compositor** para colocar la petición sugerida en el cursor, revísala y envíala manualmente.
5. Usa `/git-message-writing` (o deja que el agente la aplique antes de commits y PR) para dar formato y validar mensajes.

## Funciones

| Acción | Detalle | Herramientas |
|---|---|---|
| Seguimiento en 6 etapas | Evalúa **1. Rama → 2. Commit → 3. Verificar → 4. Compartir (Push · PR) → 5. Fusionar → 6. Desplegar**. | Pestaña **Etapas** / chip |
| Evidencia de verificación | Comprueba pruebas o builds superados ejecutados en la sesión (y si hubo ediciones posteriores), o tareas de verificación completadas. | Etapa 3 **Verificar** |
| Vista previa saliente | Lista hasta 20 asuntos de commit salientes, cambios de archivos/líneas y hasta 30 archivos sin commit excluidos. | Desplegable **Saliente** |
| Estado de PR en GitHub | Consulta estado de PR, borrador/cerrado, comprobaciones CI y revisión con `gh pr view`, avisando si falta sesión o hay fallos. | Insignias etapas 4–5 |
| Seguimiento multi-repo | En carpetas con varios repositorios sigue automáticamente el usado por la sesión o permite fijar uno. | Selector **Repositorio** |
| Petición y glosario | Inserta peticiones sugeridas sin enviar automáticamente y explica términos Git en lenguaje claro. | **Insertar en compositor** / **Glosario** |
| Habilidad de mensajes | Registra `git-message-writing` y el validador `check-message.mjs` en DSH. | `/git-message-writing` |

Estrictamente de solo lectura: nunca ejecuta `git fetch`, `git push`, `git merge` ni comandos de escritura.

## Limitaciones

- **Cantidad y tamaño**: Muestra hasta 20 commits salientes (asunto máx. 200 caracteres), 30 cambios sin commit y 3 nombres de checks fallidos. La búsqueda multi-repo recorre hasta profundidad 3 y 600 directorios, listando hasta 40 repositorios; inspecciona los últimos 600 eventos y 60 comandos de sesión.
- **Límites de llamadas**: No aplica (sin límites de API de pago). Consulta `/api/dsh-git-stage` cada 10s mientras está visible; el servidor cachea PR 30s, rama base 60s y lista de repos 10s (tiempo límite de 5s por comando CLI).
- **Inicio de sesión y permisos**: Las etapas 1–3 no requieren cuenta. Consultar PR, checks y revisiones en las etapas 4–5 requiere tener instalado `gh` CLI y autenticado mediante `gh auth login`.
- **Actualidad de los datos**: El pie indica la hora de lectura y se actualiza cada 10s, tras actividad de herramientas o cambios de tareas/estado (además de **Actualizar ahora**). Al no ejecutar `git fetch`, los cambios remotos de terceros no se ven hasta sincronizar localmente.
- **Funciones no disponibles**: Al ser solo lectura no crea ramas, hace commit, push, merge ni tags directamente (**Insertar en compositor** tampoco envía solo). No lee registros reales de despliegue (infiere por `wrangler.*`, `scripts.deploy` o etiquetas `v*`). No soporta PR fuera de GitHub.
- **Estado del servicio**: Depende de ranuras oficiales de DSH (`conversation.view`, `conversation.session.header.utilities`, `skills`) y de la salida local de `git` y `gh`; revalidar tras actualizaciones.
- **Coste**: Gratuito.
- **Privacidad y almacenamiento**: No envía código ni conversación fuera (solo `gh pr view` para la rama actual). No guarda archivos en disco; solo recuerda el repositorio fijado por sesión en `localStorage` (`dsh-git-stage:repo:<sessionId>`).
- **Región e idioma**: Sin restricciones. Textos, glosario y peticiones siguen el idioma activo de DSH (9 idiomas); la documentación interna de la habilidad `git-message-writing` está en coreano.
- **Red**: Etapas 1–3 y la habilidad funcionan sin conexión; solo las etapas 4–5 requieren internet para consultar GitHub mediante `gh`.

## Desactivar y desinstalar

- Desactivar: apaga la tarjeta en Complementos; los repositorios e historial Git no se modifican.
- Desinstalar: `./install.sh --remove` o **Eliminar**; no deja carpetas de datos (solo claves opcionales `dsh-git-stage:repo:*` en `localStorage`).
