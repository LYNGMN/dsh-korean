# Markdown

Mejora la visualización e interacción de Markdown en las respuestas del chat y en la barra lateral derecha con seis funciones integradas. Todo se ejecuta localmente en tu dispositivo sin servidores externos, cuentas ni claves API.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Markdown** en la página de Complementos de DSH.
2. En la sección **Funciones** dentro de los detalles del complemento, activa o desactiva individualmente la vista previa de notas, diagramas, enlaces de ruta, tarjetas Markdown o botones de desplazamiento (se aplica al instante sin reiniciar).
3. Úsalo directamente sobre notas al pie, bloques ```` ```mermaid ```` / ```` ```mmd ```` o ```` ```markdown ```` / ```` ```md ```` en el chat y en la cabecera de vista previa de archivos a la derecha.

Ejemplos de uso:

- Pasar el cursor sobre una nota al pie para previsualizarla y hacer clic para saltar entre texto y nota
- Alternar un diagrama ```` ```mermaid ```` entre gráfico y código, hacer zoom en pantalla completa o exportar a SVG/PNG/`.mmd`
- Pulsar Vista de lectura (ojo), Copiar archivo completo o Descargar en la cabecera de vista previa lateral

## Funciones

| Acción | Detalle | Herramientas |
|---|---|---|
| Vista previa de notas | Previsualiza notas al pasar el cursor o enfocar y permite saltar entre texto y nota. | Opción `footnote` (activa por defecto) |
| Diagramas | Dibuja bloques ```` ```mermaid ```` / ```` ```mmd ```` con colores del tema DSH, vista fuente, copia, zoom y exportación SVG/PNG/`.mmd`. | Opción `mermaid` (activa por defecto) |
| Enlaces de ruta | Convierte rutas absolutas existentes en código en línea dentro de vistas Markdown en enlaces clicables (abre pestaña o muestra en Finder con `↗`). | Opción `pathLinks` (activa por defecto) |
| Vista previa de bloques Markdown | Renderiza bloques ```` ```markdown ```` / ```` ```md ```` como tarjetas formateadas con vista fuente, copia y guardado `.md`. | Opción `markdownCard` (activa por defecto) |
| Botones de desplazamiento | Muestra botones flotantes arriba/abajo al leer vistas `/plan`, documentos Markdown y archivos de texto o código. | Opción `scrollNav` (`Desactivado` · `Al desplazar` · `Siempre`, por defecto `Al desplazar`) |
| Herramientas de documento y archivo | Añade Copiar todo / Descargar a vistas `/plan` e iconos de Vista de lectura, Copiar archivo completo y Descargar en cabeceras de texto/Markdown/código/CSV/TSV/HTML. Al hacer clic en la ruta de la cabecera de la vista previa o de la lista de archivos (o pulsar Enter) se copia la ruta completa. | Siempre activo |

Este complemento solo muestra y exporta contenido; nunca modifica archivos del espacio de trabajo ni el historial del chat.

## Limitaciones

- **Cantidad y tamaño**: Los diagramas Mermaid admiten hasta 50.000 caracteres (`MAX_TEXT`), 500 aristas (`MAX_EDGES`) y caché de 60 elementos. Los enlaces de ruta reconocen rutas de 4 a 1.024 caracteres (`MAX_PATH`) con caché de 500 comprobaciones. Los nombres `.md` generados por título tienen un máximo de 60 caracteres. Los botones de desplazamiento aparecen cuando el desplazamiento supera 160 px y ocultan el botón del extremo a menos de 80 px del borde.
- **Límites de llamadas**: No aplica. Todo se procesa localmente en el navegador sin llamadas externas.
- **Inicio de sesión y permisos**: No requiere cuenta ni claves. Copiar y descargar archivos completos usa el servicio `remote.workspaceFiles.readBytes` de DSH.
- **Actualidad de los datos**: No aplica. Lee directamente el chat abierto, el DOM de vista previa y los archivos actuales.
- **Funciones no disponibles**: No añade botones de cabecera a hojas binarias como `.xlsx`. El botón de vista de lectura (ojo) solo aparece en visores de texto y Markdown, y su estado por pestaña vive solo en memoria. Las tarjetas Markdown solo permiten enlaces seguros (`http://`, `https://`, `mailto:`) y no usan `innerHTML`.
- **Estado del servicio**: Depende de los puntos de extensión de DSH (`conversation.chat.markdown.fence`, `sidebar.right.tab.document.action`) y su estructura DOM; revalidar tras actualizaciones de DSH.
- **Coste**: Gratuito. Usa una copia local de Mermaid sin servicios de pago.
- **Privacidad y almacenamiento**: No envía datos fuera. Solo guarda las cinco opciones en `localStorage` del navegador (`dsh-markdown:options`); el modo de lectura por pestaña permanece en memoria.
- **Región e idioma**: Sin límites regionales. Opciones, botones y avisos están disponibles en los 9 idiomas de DSH.
- **Red**: No requiere internet. Funciona sin conexión.

## Ajustes

Configurados en **Funciones** dentro de la ficha del complemento (clave `localStorage`: `dsh-markdown:options`):

| Clave | Predeterminado | Significado |
|---|---|---|
| `footnote` | `true` | Vista previa y salto de notas al pie |
| `mermaid` | `true` | Renderizado de diagramas Mermaid/mmd |
| `pathLinks` | `true` | Enlaces a rutas absolutas en vistas Markdown |
| `markdownCard` | `true` | Tarjetas formateadas para bloques markdown/md |
| `scrollNav` | `'auto'` | Botones de desplazamiento (`'off'`, `'auto'`, `'always'`) |

## Desactivar y desinstalar

- Desactivar: Apaga cada función en la página de detalles o desactiva **Markdown** en Complementos de DSH.
- Desinstalar: Ejecuta `./install.sh --remove` o elimínalo desde Complementos. Solo permanece la clave `dsh-markdown:options` en `localStorage`.
