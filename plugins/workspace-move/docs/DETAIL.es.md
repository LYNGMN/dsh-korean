# Mover espacio de trabajo

Mueve conversaciones de la barra lateral de DSH a otro espacio de trabajo o envía conversaciones innecesarias a la Papelera. Solo opera con registros locales de DSH en este equipo, sin cuenta, claves ni internet.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Mover espacio de trabajo** en Complementos de DSH.
2. Abre el menú **…** de la conversación que quieres mover.
3. Elige **Mover a espacio de trabajo**.
4. Selecciona el destino y pulsa **Mover**.
5. Pulsa **Cerrar** en el resumen o **Deshacer** si te equivocaste.
6. Para la conversación abierta actual, usa **Reiniciar y mover** y cierra y reabre DSH por completo; conservará su ID de sesión.

También puedes **arrastrar y soltar** una conversación sobre otro espacio de trabajo en la barra lateral.

## Funciones

| Acción | Detalle | Herramientas |
|---|---|---|
| Mover ahora | Mueve una conversación cerrada conservando ID, título e historial. | Menú `…` → **Mover a espacio de trabajo** → **Mover** |
| Reiniciar y mover | Programa mover la conversación abierta para el próximo inicio con el mismo ID y muestra una insignia de destino. | Confirmación → **Reiniciar y mover** |
| Cancelar reserva | Cancela el movimiento programado sin tocar la conversación. | Confirmación → **Cancelar reserva** |
| Arrastrar y soltar | Arrastra una fila sobre otro espacio de trabajo para moverla. | Barra lateral |
| Deshacer | Devuelve la conversación recién movida a su origen. | Resultado → **Deshacer** |
| Eliminar sesión | Envía el registro a la Papelera y lo quita de la lista. | Menú `…` → **Eliminar sesión** |

## Limitaciones

- **Cantidad y tamaño**: Procesa una sesión cada vez. Límite por defecto de 16 MiB comprimidos (`maxArtifactBytes` 16777216 bytes).
- **Límites de llamadas**: No aplica. Sin servicios externos.
- **Inicio de sesión y permisos**: No aplica. Sin cuenta ni claves; usa la ruta autenticada local `/api/workspace-move`.
- **Actualidad de los datos**: No aplica. Opera sobre registros locales; los movimientos programados se aplican al reiniciar.
- **Funciones no disponibles**: Las sesiones abiertas requieren **Reiniciar y mover**. No mueve subagentes, destinos sin carpeta ni sesiones abiertas en otra ventana. Sin selección múltiple.
- **Estado del servicio**: Sincroniza cabeceras y listas locales ante la falta de función nativa en DSH; revalidar tras actualizaciones.
- **Coste**: Gratuito.
- **Privacidad y almacenamiento**: No envía nada fuera. Guarda hasta 5 copias de seguridad en `~/.dsh/dsh-workspace-move/backups/` y mueve borrados a `~/.Trash` (o `removed/`).
- **Región e idioma**: Sin restricciones. Menús, diálogos y avisos siguen el idioma activo de DSH sin importar el idioma de la conversación.
- **Red**: No requiere internet.

## Desactivar y desinstalar

- Desactivar: apaga la tarjeta en Complementos.
- Desinstalar: `./install.sh --remove` o **Eliminar**; puedes borrar `~/.dsh/dsh-workspace-move/` manualmente.
