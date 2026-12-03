# Claves de respaldo de modelo

Registra hasta 4 claves API de respaldo (ranuras 2–5) por proveedor de modelos y cambia automáticamente a la siguiente clave disponible cuando la activa falla por autenticación (401/403), cuota/saldo (402) o límite de velocidad (429) antes de emitir salida. Mantiene intacta la clave principal redirigiendo las lecturas mediante `*_ACTIVE_KEY`.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Claves de respaldo de modelo** en Complementos de DSH.
2. En **Ajustes → Modelos**, abre `llm-deepseek` (`DEEPSEEK_API_KEY`) o cualquier proveedor `llm-pi-ai` con `apiKeyEnv` y guarda su clave principal.
3. En el panel **Claves de respaldo del modelo** bajo la tarjeta, introduce claves desde la Clave 2 y pulsa **Guardar claves**.
4. En el chat, elige **Claves de modelo** (`/model-keys`) en el menú `/` o escribe un comando para ver el estado o cambiar manualmente.

Ejemplos de comandos:

- `/model-keys` — muestra el estado de las ranuras de todos los proveedores
- `/model-keys next deepseek-official` — cambia a la siguiente clave configurada
- `/model-keys sync deepseek-official` — vuelve a la clave 1 (principal)

## Funciones

| Acción | Detalle | Herramientas y comandos |
|---|---|---|
| Cambio automático | Pasa a la siguiente clave usable y reintenta la misma solicitud si falla antes de emitir fragmentos visibles. | Hook `llm/stream` |
| Panel de respaldo | Guarda claves de respaldo (2–5) bajo Ajustes → Modelos y muestra ranura activa y vista enmascarada. | Ajustes → Modelos → **Claves de respaldo del modelo** |
| Consultar estado | Muestra el estado de cada ranura (`active`, `ready`, `resting`) en texto o JSON sin exponer claves. | `/model-keys status [route]` / `/model-keys describe <route>` |
| Cambio manual | Avanza a la siguiente clave o vuelve a la primera limpiando los descansos. | `/model-keys next <route>` / `/model-keys sync <route>` |
| Registro de cambios | Lista hasta 50 decisiones recientes y si la redirección está activa. | `/model-keys log [route]` |
| Guardar por comando | Guarda claves en ranuras válidas mediante líneas `REF=valor`. | `/model-keys set <REF=valor>` |

Guarda las claves de respaldo y `*_ACTIVE_KEY` en el almacén de credenciales de DSH sin sobrescribir la clave principal.

## Limitaciones

- **Cantidad y tamaño**: El panel admite 4 claves de respaldo por proveedor (2–5; `spareSlots` acepta 1–9 en configuración). El registro en memoria guarda hasta 50 entradas.
- **Límites de llamadas**: Sin límite propio del complemento; las claves con error 429 descansan 60 s (`rateLimitCooldownMs: 60000`) y las rechazadas o sin saldo (401/402/403) descansan 6 h (`rejectedCooldownMs: 21600000`).
- **Inicio de sesión y permisos**: Solo aplica a proveedores con `apiKeyEnv` (`llm-deepseek`, `llm-pi-ai`). Los proveedores por cuenta/OAuth (como `deepseek-account`) no muestran panel. Almacenes de solo lectura no permiten guardar.
- **Actualidad de los datos**: La caché de proveedores dura hasta 3 s (`DISCOVERY_TTL_MS: 3000`). Los tiempos de descanso y el registro viven en memoria y se reinician al cerrar DSH.
- **Funciones no disponibles**: No cambia si ya comenzó a transmitirse salida visible (`text-delta`, `reasoning-delta`, `tool-call-start`, `tool-call-delta`). Errores de red/tiempo de espera, exceso de contexto, peticiones inválidas o cancelaciones no activan el cambio. Claves de una misma cuenta comparten saldo.
- **Estado del servicio**: Envuelve `credentials.resolve` de DSH; conviene verificar tras actualizaciones de DSH.
- **Coste**: El complemento es gratuito; el consumo de API depende de cada proveedor.
- **Privacidad y almacenamiento**: Las claves se guardan localmente en el almacén de credenciales de DSH (`~/.dsh/.credentials.yaml`, modo 600) y nunca se envían ni aparecen en registros o `/api/dsh-model-key-failover/providers`.
- **Región e idioma**: Sin límites regionales. Paneles, menú `/` y mensajes soportan los 9 idiomas de DSH.
- **Red**: La gestión local funciona sin internet; el cambio automático actúa durante solicitudes en línea a modelos.

## Ajustes

| Clave | Predeterminado | Significado |
|---|---|---|
| `spareSlots` | `4` | Ranuras de respaldo por proveedor (1–9) |
| `rateLimitCooldownMs` | `60000` | Pausa tras límite de velocidad 429 (ms, 60 s) |
| `rejectedCooldownMs` | `21600000` | Pausa tras rechazo o saldo agotado (ms, 6 h) |
| `exclude` | `[]` | Rutas de proveedores excluidas |

## Desactivar y desinstalar

- Desactivar: Apaga **Claves de respaldo de modelo** en Complementos de DSH para detener la redirección y usar solo la clave principal.
- Desinstalar: Ejecuta `./install.sh --remove` o quítalo desde Complementos. Las entradas `*_API_KEY_2`–`_5` y `*_ACTIVE_KEY` permanecen en el almacén de credenciales salvo eliminación manual.
