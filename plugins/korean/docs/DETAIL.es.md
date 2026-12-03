# Paquete de idioma coreano

Añade el idioma coreano (`ko`) a DeepSeek Harness (DSH) en Configuración → General → Idioma e incorpora selectores de fuente para texto, código y terminal. Solo emplea las API oficiales de idioma y tema de DSH sin modificar archivos de la aplicación, y no requiere cuenta, claves ni internet.

No es un complemento oficial de DeepSeek.

## Cómo usar

1. Activa **Paquete de idioma coreano** en Complementos de DSH.
2. En **Configuración → General → Idioma**, selecciona coreano; la ventana se recargará automáticamente para aplicarlo.
3. Debajo del tamaño de fuente en **Configuración → General**, elige fuentes instaladas en **Elegir fuente de texto**, **Elegir fuente de código** y **Elegir fuente de terminal**.

## Funciones

| Acción | Detalle | API / Ubicación |
|---|---|---|
| Registrar idioma coreano | Añade `ko` y registra diccionarios de interfaz basados en DSH `0.2.2-rc.5` (macOS). | `ctx.locale.addLanguage`, `ctx.locale.register` |
| Tarjetas integradas | Envuelve `locale.resolveText` para traducir nombres y descripciones de tarjetas integradas sin entrada `ko`. | `packages/ko.json` |
| Recarga al cambiar idioma | Recarga la ventana `250 ms` después de cambiar el idioma en Configuración para actualizar todas las vistas. | `reloadOnLocaleChange` |
| Selector de fuentes | Detecta mediante lienzo (`canvas`) las fuentes candidatas instaladas (11 de texto, 29 de código/terminal). | **Configuración → General** (`order: 12`) |
| Fuentes recomendadas iniciales | Si una categoría sigue en valor predeterminado, aplica una vez `Pretendard`, `D2Coding` o `IBM Plex Mono` si están instaladas. | `applyRecommended` |
| Respaldo monoespaciado coreano | Añade `D2Coding, NanumGothicCoding` tras las 24 fuentes de código latinas para alinear texto coreano en código. | `CODE_FONTS` |
| Secciones de detalle | Muestra las secciones **DSH Korean** y **Creador** en los detalles de `@dsh-korean/*` y conserva saltos de línea. | `plugins.detail.section`, `DETAIL_BREAKS` |

Los diccionarios operan en memoria y las fuentes elegidas se guardan en los ajustes de tema de DSH (`ctx.theme.setFontFamily`).

## Lo que permanece sin traducir

- Barra de menú de macOS, menú de bandeja, ventana de actualización y ventana de bienvenida (diccionario del proceso principal)
- Errores sin procesar del servidor (Host) y descripciones de herramientas
- Identificadores internos (`ui-chat`, `agent-loop`), complementos de terceros, índice del mercado y salida CLI de `dsh`

## Limitaciones

- **Cantidad y tamaño**: Evalúa 11 candidatas de texto y 29 de código/terminal (5 monoespaciadas coreanas + 24 latinas) mostrando solo las instaladas. Diccionarios basados en DSH `0.2.2-rc.5` (macOS).
- **Límites de llamadas**: No aplica. Solo usa servicios locales de cliente DSH (`locale`, `theme`, `slots`).
- **Inicio de sesión y permisos**: No aplica. Sin cuenta ni claves; la detección usa comparación local de ancho en `canvas` (`72 px`).
- **Actualidad de los datos**: Basado en DSH `0.2.2-rc.5` (macOS). Cadenas nuevas o modificadas en versiones posteriores permanecen en inglés hasta actualizar el paquete. Las fuentes instaladas se reevalúan al abrir Configuración.
- **Funciones no disponibles**: No traduce menús del proceso principal de macOS, errores/herramientas del Host, complementos externos sin `ko`, índice del mercado ni CLI `dsh`. No incluye archivos de fuentes; deben instalarse aparte.
- **Estado del servicio**: Usa la API de complementos sin tocar binarios de DSH. Cambios futuros en `locale.resolveText` o ranuras de tema pueden afectar partes opcionales manteniendo el diccionario principal.
- **Coste**: Gratuito.
- **Privacidad y almacenamiento**: No envía nada fuera. Las fuentes quedan en DSH; el estado de recomendadas se guarda en `localStorage` (`dsh-korean:font-picker:recommended`) y la pausa de recarga (`3.000 ms`) en `sessionStorage` (`dsh-korean:locale-reload-at`).
- **Región e idioma**: Sin restricciones. Añade coreano (`ko`); el selector soporta los 9 idiomas de DSH y la sección de creador 10 idiomas incluido chino tradicional.
- **Red**: No requiere internet. Funciona sin conexión.

## Desactivar y desinstalar

- Desactivar: apaga **Paquete de idioma coreano** en Complementos; DSH volverá al idioma del navegador/SO conservando las fuentes elegidas.
- Desinstalar: `./install.sh --remove` o desde la página de Complementos.
