# Ordenar espacio de trabajo

Configura el criterio y sentido de ordenación de sesiones por separado para cada espacio de trabajo en la barra lateral de DSH. Solo usa el estado local y marcas de creación de DSH, sin cuenta, claves ni internet.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Ordenar espacio de trabajo** en Complementos de DSH.
2. Abre el menú **…** (o clic derecho) de un espacio de trabajo en la barra lateral.
3. Sitúa el cursor sobre **Ordenar por** y elige un criterio (**Última actualización**, **Fecha de creación**, **Nombre**, **Orden personalizado**).
4. Si hace falta, cambia entre **Descendente** y **Ascendente** abajo en el submenú (las fechas empiezan descendentes, el nombre ascendente; en orden personalizado no aplica).
5. La opción activa muestra una marca y se aplica de inmediato solo a esa carpeta.

## Funciones

| Acción | Detalle | Herramientas |
|---|---|---|
| Por última actualización | Ordena las sesiones según su última actividad (`updatedAt`). | Menú del espacio → **Ordenar por** → **Última actualización** |
| Por fecha de creación | Ordena según la marca temporal de creación (`createdAt`). | Menú del espacio → **Ordenar por** → **Fecha de creación** |
| Por nombre | Ordena títulos de forma natural (Hangul antes que latino, números por valor). | Menú del espacio → **Ordenar por** → **Nombre** |
| Orden personalizado | Desactiva la ordenación automática y conserva el orden manual. | Menú del espacio → **Ordenar por** → **Orden personalizado** |
| Cambiar sentido | Alterna entre **Descendente** y **Ascendente**. | **Ordenar por** → **Descendente** / **Ascendente** |
| Mantenimiento automático | Reordena al cambiar sesiones y vuelve a Orden personalizado si arrastras una sesión manualmente. | Automático en barra lateral |

Solo modifica el orden visual (`setSessionOrder`) del espacio elegido y las preferencias en el navegador, sin tocar historiales ni otras carpetas.

## Limitaciones

- **Cantidad y tamaño**: Sin límite de sesiones. Mantiene fijadas arriba y archivadas abajo, ordenando dentro de cada grupo; las sesiones sin título o fecha van al final del grupo.
- **Límites de llamadas**: No aplica. Sin servicios externos; solo consulta la ruta local autenticada `GET /api/workspace-sort/created` al usar **Fecha de creación**.
- **Inicio de sesión y permisos**: No aplica. Sin cuentas ni claves.
- **Actualidad de los datos**: Reordena en tiempo real cuando cambia la lista. **Fecha de creación** lee `createdAt` de las cabeceras locales y se desactiva si falla.
- **Funciones no disponibles**: No reordena los espacios de trabajo entre sí ni modifica el orden global del filtro de DSH. Las sesiones fijadas y archivadas conservan su bloque.
- **Estado del servicio**: Usa el almacén interno de `sidebar.workspaces` en lugar de una API pública. Si una actualización de DSH cambia esa estructura, el menú se oculta sin modificar nada.
- **Coste**: Gratuito.
- **Privacidad y almacenamiento**: No envía datos fuera. La ruta local solo devuelve `{ sessionId: createdAtMs }` sin títulos ni contenido. Los ajustes se guardan en `localStorage` (`lyngmn.dsh-workspace-sort.v2`).
- **Región e idioma**: Sin restricciones. Los menús siguen el idioma activo de DSH (9 idiomas); la comparación por **Nombre** usa `Intl.Collator('ko', { numeric: true })`.
- **Red**: No requiere internet.

## Desactivar y desinstalar

- Desactivar: apaga la tarjeta en Complementos; se conserva el orden actual y se detiene el reordenado automático.
- Desinstalar: `./install.sh --remove` o **Eliminar**; puedes borrar `lyngmn.dsh-workspace-sort.v2` de `localStorage` si lo deseas.
