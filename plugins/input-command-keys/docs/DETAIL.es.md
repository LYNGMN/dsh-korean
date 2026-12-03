# Atajos de comandos

Ejecuta plan, objetivo, compactar, permisos, modelo, búsqueda web y tema claro/oscuro directamente desde el teclado y muestra el modo de plan y el objetivo actual como etiquetas bajo el cuadro de entrada. Funciona íntegramente en DSH sin cuentas, claves ni conexión a internet.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Atajos de comandos** en la página de complementos de DSH.
2. Cierra por completo (⌘Q) y vuelve a abrir DSH. Las etiquetas `Objetivo · Plan · Búsqueda · Modelo` aparecerán abajo a la derecha en el cuadro de entrada.
3. Pulsa los atajos en una conversación. En Windows y Linux usa Ctrl en lugar de ⌘.

| Acción | macOS | Windows y Linux |
|---|---|---|
| Activar o desactivar modo de plan (`/plan`, `/plan off`) | ⌘⇧P | Ctrl+Shift+P |
| Establecer o pausar objetivo (`/goal`) | ⌘⇧G | Ctrl+Shift+G |
| Compactar historial (`/compact`) | ⌘⇧C | Ctrl+Shift+C (Alt+Shift+C en Linux) |
| Elegir permisos (`/permission`) | ⌘⌥P | Ctrl+Alt+P |
| Elegir modelo (`/model`) | ⌘⇧M | Ctrl+Shift+M |
| Activar o desactivar búsqueda web | ⌘⇧S | Ctrl+Shift+S |
| Cambiar tema claro/oscuro | ⌘⇧D | Ctrl+Shift+D |

4. Escribe un objetivo y pulsa ⌘⇧G para fijarlo y limpiar el cuadro. Púlsalo con el cuadro vacío para pausar un objetivo activo o reanudar uno pausado.

## Funciones

| Función | Detalle | Herramientas y comandos |
|---|---|---|
| Modo de plan | Activa o desactiva con el atajo o la etiqueta **Plan**; se vuelve azul al activarse. | `/plan`, `/plan off` |
| Objetivo | Fija, edita, pausa o reanuda desde el cuadro de entrada y muestra el objetivo activo en la etiqueta **Objetivo**. | `/goal`, `/goal edit`, `/goal pause`, `/goal resume` |
| Compactar | Compacta el historial de la conversación actual. | `/compact` |
| Permisos y modelo | Abre los selectores integrados de DSH en el cuadro de entrada. | `/permission`, `/model` |
| Búsqueda | Alterna el botón del complemento de búsqueda. | Botón de búsqueda |
| Tema | Pasa a oscuro si la ventana está clara y a claro si está oscura. Aunque el ajuste sea «Sistema», queda fijado al contrario de lo que ves. Funciona sin una conversación abierta. | Ajustes de DSH → Apariencia |
| Personalizar teclas | Todos los atajos aparecen en Atajos de DSH (⌘/ o Configuración → General → Editar atajos). | Atajos de DSH |

Este complemento solo envía un comando de DSH o abre un botón integrado; no modifica archivos. El único ajuste que cambia es la apariencia de DSH (claro/oscuro), con la tecla de tema.

## Limitaciones

- **Cantidad y tamaño**: Siete atajos y dos etiquetas (Plan y Objetivo). En cuadros estrechos, la etiqueta de Objetivo muestra solo el icono y el estado de pausa o bloqueo.
- **Límites de llamadas**: No aplica. No llama a servicios externos.
- **Inicio de sesión y permisos**: No aplica. No requiere cuenta ni claves. El atajo de permisos solo abre el selector sin cambiar permisos directamente.
- **Actualidad de los datos**: Refleja en tiempo real el estado de la conversación actual en DSH sin almacenar datos aparte.
- **Funciones no disponibles**: Borrar un objetivo no tiene atajo (usa el banner de DSH o `/goal clear`). En la versión web, el navegador reserva ⌘⇧ y debes asignar las teclas manualmente. Si el complemento de búsqueda está apagado, su atajo solo muestra el motivo.
- **Estado del servicio**: Depende del servicio de atajos y ranuras del cuadro de entrada de DSH; si cambian en una actualización, conviene volver a comprobarlo.
- **Coste**: Gratuito. Cualquier llamada al modelo desde `/compact` o `/plan` sigue la tarificación habitual de DSH.
- **Privacidad y almacenamiento**: No guarda ni envía nada. Los atajos editados y el tema elegido con la tecla de tema los guarda DSH.
- **Región e idioma**: Las etiquetas y nombres de atajos siguen el idioma activo de DSH. Las letras usan iniciales en inglés (S de Search; D de Dark; ⌘⌥P porque Plan usa P).
- **Red**: No requiere internet; solo los comandos que invocan un modelo usan la red de DSH.

## Desactivar y desinstalar

- Desactivar temporalmente: apaga la tarjeta en Complementos de DSH para recuperar la etiqueta Plan original.
- Desinstalar: ejecuta `./install.sh --remove` o pulsa **Eliminar** en Complementos. No deja datos residuales.
