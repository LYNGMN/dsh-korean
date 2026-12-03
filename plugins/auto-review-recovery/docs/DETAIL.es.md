# Recuperación de revisión automática

Reduce las interrupciones de herramientas cuando la revisión automática (Auto review) de DSH falla por límites de tasa o errores temporales. Envuelve únicamente los flujos de revisión automática (`purpose: 'auto-review'`), reintenta fallos transitorios y pasa a aprobación manual si se agotan los intentos.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Recuperación de revisión automática** en Complementos de DSH.
2. Usa una sesión con **Auto review** activado; funciona de inmediato con los valores por defecto (`maxRetries: 3`, `initialDelayMs: 500`, `maxDelayMs: 8000`, `jitterRatio: 0.2`, `askOnFailure: true`, `reasonLanguage: 'auto'`).
3. Si aparece un error `429`, `5xx` o tiempo agotado durante la revisión, el complemento espera con retroceso exponencial y reintenta.
4. Si todos los reintentos fallan, abre una solicitud de aprobación manual en lugar de bloquear la herramienta. Opcionalmente configura `fallback` en `cordis.patch.yml`.

## Funciones

| Acción | Detalle | Hooks / Opciones |
|---|---|---|
| Reintento ante errores temporales | Reintenta `RATE_LIMIT`, `SERVER`, `TIMEOUT`, `TRANSPORT`, `EMPTY_RESPONSE` y `HTTP_429`/`500`/`502`/`503`/`504` con retroceso exponencial (500 ms inicial, máx. 8.000 ms, jitter `0.2`). | Hook `llm/stream` (`purpose: 'auto-review'`) |
| Búfer de flujo | Almacena hasta 2.000 fragmentos o 2 MiB por intento para no filtrar salidas parciales al reintentar. | Búfer `collect` |
| Modelo alternativo | Si se define `fallback: { provider, model }`, redirige desde el intento `fallbackAfter` (por defecto `2`). | `fallback`, `fallbackAfter` |
| Aprobación manual | Convierte `AUTO_REVIEW_FAILED` en `ask` con mensajes en los 9 idiomas de DSH. | Hook `tools/pre-execute` (`askOnFailure: true`) |
| Idioma del motivo | Con `reasonLanguage: 'auto'`, pide redactar `reason` de denegación en el idioma activo de DSH. | `reasonLanguage` |

No guarda archivos en disco y nunca anula denegaciones reales (`AUTO_REVIEW_DENIED`) ni devuelve `allow` por su cuenta.

## Limitaciones

- **Cantidad y tamaño**: Búfer máximo de 2.000 fragmentos (`MAX_COLLECT_CHUNKS`) o 2 MiB (`2 * 1024 * 1024` bytes) por flujo. El detalle de error mostrado se recorta a 240 caracteres. Rangos válidos: `maxRetries` 0–10, `initialDelayMs` 10–60.000 ms, `maxDelayMs` `initialDelayMs`–120.000 ms, `jitterRatio` 0–1.
- **Límites de llamadas**: No elimina los límites de la cuenta; reduce bloqueos mediante reintentos y respaldo manual. No reintenta errores de autenticación, `quota`, longitud de contexto o cancelación (`AbortError`/`ABORTED`).
- **Inicio de sesión y permisos**: Usa las credenciales configuradas en DSH. Cuando actúa `askOnFailure`, una persona debe aprobar; en ejecución `headless` sin aprobador seguirá fallando.
- **Actualidad de los datos**: No aplica. No almacena caché; procesa en tiempo real cada flujo de revisión.
- **Funciones no disponibles**: No actúa si Auto review está desactivado ni en chats normales (`purpose !== 'auto-review'`). Mantiene intactas las denegaciones `AUTO_REVIEW_DENIED`. No cambia de modelo sin `fallback`; las llamadas aprobadas por respaldo se ejecutan sin revisión automática.
- **Estado del servicio**: Depende de `llm/stream`, `tools/pre-execute` y el código `AUTO_REVIEW_FAILED` de DSH; revalidar tras actualizaciones.
- **Coste**: El complemento es gratuito; los reintentos y llamadas a `fallback` consumen cuota del proveedor de modelos configurado.
- **Privacidad y almacenamiento**: No escribe nada en disco. Los reintentos permanecen en el mismo proveedor por defecto; activar `fallback` envía la entrada de revisión al proveedor alternativo.
- **Región e idioma**: Sin restricciones. Los avisos cubren los 9 idiomas de DSH y `reasonLanguage: 'auto'` solicita el motivo de denegación en el idioma activo (inglés conserva el texto base).
- **Red**: Requiere internet para llamar al modelo de revisión. Sin red, agota los reintentos y pasa a aprobación manual o falla.

## Desactivar y desinstalar

- Desactivar: apaga la tarjeta en Complementos de DSH para volver al comportamiento estándar.
- Desinstalar: `./install.sh --remove` o **Eliminar**; no deja carpeta de datos.
