# Analítica desactivada

DSH Desktop añade un ID de dispositivo, un ID de cuenta, la versión de la app y datos del sistema operativo, la CPU y la memoria a los eventos de la interfaz (abrir la app, el botón de enviar, cambiar de modelo, pulsar menús y botones de complementos, etc.) y los envía al recopilador de DeepSeek. La app no tiene ningún ajuste para apagarlo. Este complemento desactiva las dos filas de configuración de DSH que lo hacen.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Al instalar el kit con `./install.sh`, este complemento se instala y queda activado.
2. Cierra DSH por completo (⌘Q) y vuelve a abrirlo. Las filas de configuración se resuelven al iniciar DSH.
3. Para volver a enviar la analítica, desactiva la tarjeta **Analítica desactivada** en la pantalla de complementos y reinicia DSH.

## Funciones

| Fila desactivada | Lo que hacía |
|---|---|
| `product-analytics` (`@deepseek-ai/dsh-client-product-analytics`) | Recoge eventos de la interfaz con ID de dispositivo, ID de cuenta, versión de la app, nombre y versión del sistema, modelo y núcleos de la CPU y tamaño de la memoria. También guarda una copia limpia de lo que escribes en el campo de instalación de complementos. |
| `desktop-product-telemetry` (`@deepseek-ai/dsh-host-product-telemetry-otel`) | Agrupa los eventos cada 30 segundos y los envía a `https://dsh-otel-collector.deepseeksvc.com/v1/logs`. |

En la configuración por defecto de DSH, ambas filas solo están activas en el perfil `desktop`. Este complemento solo sobrescribe `disabled: true` en las dos filas y no toca ningún otro valor. Todo el código de la interfaz de DSH que las usa ya admite que no haya analítica, así que la app se ve y funciona igual.

## Limitaciones

- **Cantidad y tamaño**: Desactiva dos filas de configuración de DSH. No añade funciones ni almacenamiento.
- **Límites de llamadas**: No aplica. El complemento no envía solicitudes.
- **Inicio de sesión y permisos**: No hacen falta. Las dos filas solo están activas en el perfil `desktop`, así que los demás perfiles no cambian.
- **Actualidad de los datos**: Deja de enviar tras reiniciar DSH. Lo que ya se envió sigue en los servidores de DeepSeek y este complemento no puede borrarlo.
- **Funciones no disponibles**: No desactiva la subida de registros de sesión (`session-telemetry-otel`), porque por defecto DSH solo envía una conversación cuando tú mandas comentarios (`FEEDBACK_ONLY`). Las solicitudes que DSH necesita para funcionar, como llamadas al modelo, inicio de sesión y comprobación de actualizaciones, no cambian. Los nuevos envíos de las versiones preliminares de DSH 0.2.3 (como las recomendaciones personalizadas) aún no se cubren.
- **Estado del servicio**: Ajustado a los nombres de fila de DSH 0.2.2-rc.5. Si una versión nueva los cambia, el complemento puede dejar de tener efecto. Las pruebas del kit comparan los nombres con el archivo original.
- **Coste**: Gratis.
- **Privacidad y almacenamiento**: El complemento no guarda ni envía nada.
- **Región e idioma**: Sin límites.
- **Red**: No hace falta. Reduce las solicitudes al recopilador.

## Desactivar y desinstalar

- Desactivar por ahora: desactiva **Analítica desactivada** en la pantalla de complementos y reinicia DSH. La analítica vuelve al valor por defecto de DSH.
- Desinstalar: ejecuta `./install.sh --remove` o quítalo en la pantalla de complementos.
