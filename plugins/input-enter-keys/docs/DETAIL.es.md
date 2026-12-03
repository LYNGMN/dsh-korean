# Tecla Enter

Elige si pulsar Enter envía el mensaje o inserta un salto de línea en DSH Desktop, procesa Enter durante la composición IME en coreano con una sola pulsación y conserva el texto posterior al cursor al elegir en el menú `/` o `@`. Solo usa eventos del navegador y `localStorage`, sin cuenta, claves ni internet.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Tecla Enter** en Complementos de DSH.
2. Ve a **Configuración → General → Al pulsar Enter** y elige **Enviar** (predeterminado) o **Nueva línea**.
3. Al escribir coreano con IME, pulsa Enter una sola vez para enviar (o insertar salto de línea).
4. Al escribir `/comando` o `@mención` delante de un texto y confirmar con Tab o Enter, el texto posterior se mantiene intacto.

## Funciones

| Acción | Detalle | Ajuste / Mecanismo |
|---|---|---|
| Alternar Enviar / Nueva línea | Añade **Al pulsar Enter** en configuración general. | **Configuración → General → Al pulsar Enter** |
| Cola fija al responder | Enviar normal mientras responde siempre pone en cola; redirigir al instante exige atajo específico. | `Cmd+Enter` (Enviar) / `Shift+Cmd+Enter` (Nueva línea), `Ctrl` en Windows |
| Evitar desvío masivo vacío | Bloquea `Cmd/Ctrl+Enter` con el cuadro vacío en estado `stop` para no desviar mensajes en cola de golpe. | Bloqueo `busyMode === 'stop'` |
| Enter único en IME coreano | Registra Enter durante la composición coreana, reenvía un Enter 30 ms tras `compositionend` y filtra duplicados (100 ms). | Controlador IME coreano |
| Protección de texto posterior | Guarda el texto plano tras el cursor antes de Tab/Enter, revisa a 0, 80 y 300 ms y lo restaura vía `paste` sintético si desaparece. | Guardia `TAIL_CHECKS_MS` |

Solo guarda `dsh-enter-keys:enterKey` en `localStorage`; no modifica registros de sesión ni configuración del servidor.

## Tabla de teclas

| Tecla | Enviar (predeterminado) | Nueva línea |
|---|---|---|
| Enter | Enviar (ocupado: **siempre a la cola**) | Nueva línea |
| Shift+Enter | Nueva línea | Nueva línea |
| Cmd+Enter (Ctrl+Enter en Windows) | **Redirigir al instante** (bloqueado si está vacío) | Enviar (ocupado: **siempre a la cola**, bloqueado si está vacío) |
| Shift+Cmd+Enter (Shift+Ctrl+Enter en Windows) | - | **Redirigir al instante** |

Con el menú `/` o `@` abierto, Enter confirma el elemento en ambos modos.

## Limitaciones

- **Cantidad y tamaño**: Guarda una sola preferencia (`send` o `newline`), sin límite de longitud de texto. La protección posterior solo restaura texto plano.
- **Límites de llamadas**: No aplica. Sin peticiones externas; solo eventos locales de teclado.
- **Inicio de sesión y permisos**: No aplica. Sin cuenta, claves ni permisos de servidor.
- **Actualidad de los datos**: No aplica. Sin datos externos; los cambios se sincronizan entre ventanas de DSH mediante eventos `storage`.
- **Funciones no disponibles**: IME distintos del coreano (japonés, chino, etc.) mantienen el comportamiento nativo de DSH. No restaura texto si se elige con el ratón o si hay chips/citas (`contenteditable="false"`) tras el cursor. La espera de composición caduca a los 1.000 ms.
- **Estado del servicio**: Usa captura de eventos en `conversation.input.overlay` y `paste` sintético; actualizaciones del DOM o mapa de teclas de DSH pueden requerir desactivarlo.
- **Coste**: Gratuito.
- **Privacidad y almacenamiento**: No envía texto ni pulsaciones al exterior. Solo guarda `dsh-enter-keys:enterKey` en `localStorage`.
- **Región e idioma**: Sin restricciones regionales. La interfaz soporta los 9 idiomas de DSH; la gestión IME de un toque apunta al IME coreano.
- **Red**: No requiere internet. Funciona sin conexión.

## Ajustes y almacenamiento

- Clave: `dsh-enter-keys:enterKey` en `localStorage` (por defecto `send`; valores `send` | `newline`)
- Ubicación: **Configuración → General → Al pulsar Enter**

## Desactivar y desinstalar

- Desactivar: apaga **Tecla Enter** en Complementos para volver al comportamiento nativo al instante.
- Desinstalar: `./install.sh --remove` o quitar desde Complementos.
