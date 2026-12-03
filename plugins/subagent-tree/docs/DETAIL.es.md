# Árbol de subagentes

Muestra los subagentes anidados bajo su sesión principal en la barra lateral de DSH Desktop. Solo lee el estado local de sesiones de DSH en este equipo, sin cuenta, claves ni internet.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Árbol de subagentes** en Complementos de DSH.
2. Ejecuta o abre una sesión principal que tenga subagentes.
3. Revisa el contador al final de la fila principal y las filas hijas desplegadas debajo.
4. Haz clic en una fila hija o pasa el cursor sobre la fila principal y elige un elemento de la tarjeta para abrir esa sesión de subagente.
5. Usa el botón de flecha que aparece al pasar el cursor sobre la fila principal para contraer o expandir las filas hijas.

## Funciones

| Acción | Detalle | Herramientas |
|---|---|---|
| Icono de conteo | Muestra el total de subagentes al final de la fila principal; se vuelve azul si hay alguno en ejecución. | Extremo derecho de la fila principal |
| Tarjeta al pasar el cursor | Lista los subagentes y su estado (En ejecución, Hecho, Detenido, Inactivo) y abre la sesión al hacer clic. | Pasar el cursor sobre la fila principal |
| Filas hijas en árbol | Muestra filas hijas con líneas de conexión, icono de estado y título debajo de la sesión principal. | Debajo de la fila principal |
| Contraer / expandir | Alterna la visibilidad de las filas hijas bajo una sesión principal. | Pasar el cursor → botón de flecha |

Solo lee la lista de sesiones para navegar; no crea, detiene ni elimina sesiones.

## Limitaciones

- **Cantidad y tamaño**: Almacena en caché en memoria hasta 200 sesiones principales. No hay límite fijo de hijos por padre, aunque muchos subagentes alargan la barra lateral.
- **Límites de llamadas**: No aplica. Sin servicios externos; limita las actualizaciones internas de proyección de DSH a una cada 5 segundos por sesión (inmediata al pasar el cursor).
- **Inicio de sesión y permisos**: No aplica. Sin cuentas, claves ni permisos adicionales.
- **Actualidad de los datos**: Se suscribe en tiempo real al estado de sesiones de DSH. Las sesiones nunca abiertas pueden cargar su catálogo en segundo plano al mostrarse por primera vez.
- **Funciones no disponibles**: Excluye subagentes en modo `external`. El estado de expansión vive solo en memoria y se reinicia al reabrir DSH. No permite crear, detener, renombrar ni eliminar subagentes desde el árbol.
- **Estado del servicio**: El icono final, la tarjeta y el botón usan ranuras oficiales de DSH (`sidebar.session.row.trailing`, `sidebar.session.row.hover`, `sidebar.workspaces.session.row.action`); las filas hijas se insertan directamente tras el nodo DOM de la fila, por lo que podrían desaparecer si cambia la estructura visual tras una actualización de DSH.
- **Coste**: Gratuito.
- **Privacidad y almacenamiento**: No envía datos fuera ni escribe archivos en disco; solo conserva caché y estado de despliegue en memoria.
- **Región e idioma**: Sin restricciones. Etiquetas y contadores siguen el idioma activo de DSH (9 idiomas).
- **Red**: No requiere internet.

## Configuración

| Clave | Valor por defecto | Significado |
|---|---|---|
| `nestedRows` | `true` | Cámbialo a `false` para ocultar las filas hijas y el botón de despliegue, dejando solo el icono final y la tarjeta. |

## Desactivar y desinstalar

- Desactivar: apaga la tarjeta en Complementos.
- Desinstalar: `./install.sh --remove` o **Eliminar**; no deja carpetas de datos.
