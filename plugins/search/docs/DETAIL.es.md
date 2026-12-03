# Búsqueda

Conecta 12 motores de búsqueda web (Exa, Brave, Naver, Kakao Daum, You.com, Parallel, Keenable, Tavily, TinyFish, Jina, Firecrawl y Bing) a DSH, añade **Búsqueda automática** (`auto`) en el orden configurado, modos combinados para Corea (`korea`, `korea-group`, `korea-seq`), el grupo Búsqueda en el menú `/` (`/search`, `/exa`, `/brave`) y un botón de **Búsqueda** por chat.

No es un complemento oficial de Exa, Brave ni de DeepSeek.

## Cómo usar

1. Activa **Búsqueda** en Complementos de DSH.
2. En la página del complemento, elige el motor predeterminado (`auto` por defecto), ordena **Orden automático de motores** y configura claves API y **Resultados por búsqueda** (aplica sin reiniciar desde la siguiente búsqueda).
3. Pregunta normalmente en el chat o elige `/search`, `/exa` o `/brave` en el grupo Búsqueda del menú `/` para fijar motor y cantidad en una sola consulta.
4. Pulsa el botón **Búsqueda** bajo el cuadro de texto para fijar un motor o desactivar la búsqueda solo en ese chat (vuelve a `auto` al reiniciar). También puedes escribir `/search off` para quitar las herramientas de búsqueda de ese chat, `/search on` para devolverlas, y `/search` con un espacio y Enter para ver el estado.

Ejemplos de comandos:

- `/search ko Seoul weather` — busca en Naver y Kakao a la vez (prioriza coincidencias)
- `/search naver 30 Seoul weather` — obtiene hasta 30 resultados de Naver solo esta vez
- `/search exa max Seoul weather` — busca en Exa con su máximo de resultados (100)
- `/exa Seoul weather` · `/brave 10 Seoul weather` — busca directamente con Exa o Brave
- `/search off` · `/search on` — quita o devuelve las herramientas de búsqueda en este chat (`/search`, un espacio y Enter muestran el estado)

## Funciones

| Acción | Detalle | Herramientas y comandos |
|---|---|---|
| Búsqueda automática | Prueba motores marcados según **Orden automático de motores** y avanza ante fallos, cero resultados o cuotas (402/429); omite motores que requieren clave ausente. | `web_search` (`auto` por defecto) / `/search auto` |
| 12 motores individuales | Conecta 6 motores que operan sin clave (`you`, `parallel`, `keenable`, `tavily`, `firecrawl`, `bing`) y 6 con clave obligatoria (`exa`, `brave`, `tinyfish`, `jina`, `naver`, `kakao`). | `engine_search`, `exa_search`, `brave_search` |
| Modos Corea combinados | Naver + Kakao juntos priorizando comunes (`korea`/`ko`), agrupados por motor (`korea-group`/`ko-group`) o en secuencia (`korea-seq`/`ko-seq`). | `/search ko`, `/search ko-group`, `/search ko-seq` |
| Líneas `/` de un uso | Fija motor y cantidad (`1`–`100` o `max`) para una petición y se pliega en un chip `Búsqueda · motor`. | `/search`, `/exa`, `/brave` |
| Interruptor por chat | Fija un motor para `web_search` o desactiva la búsqueda manteniendo `web_fetch` disponible. | Botón **Búsqueda** del editor, `/search off`, `/search on`, `/search` (estado) |

Envía las consultas a los motores externos elegidos y guarda únicamente el orden, los límites y las claves API en la configuración y almacén de credenciales de DSH.

## Limitaciones

- **Cantidad y tamaño**: 10 resultados por defecto (`DEFAULT_COUNT: 10`); los comandos admiten `1`–`100` o `max`, limitados por motor: 100 en Exa, Naver, Firecrawl y You.com con clave; 50 en Kakao, Keenable y You.com sin clave; 20 en Brave, Tavily, Jina y Parallel con clave; 10 en TinyFish, Bing y Parallel sin clave (fijo). Fragmentos de Exa: 400 caracteres por defecto (máx. 2.000). Límite de argumentos: 4.000 caracteres (`MAX_ARGS`).
- **Límites de llamadas**: You.com (100/día sin clave, ~20.000 en 60 días con clave), Keenable (1.000/h por IP sin clave, 100.000/mes con clave), Naver (25.000/día), Kakao (30.000/día), TinyFish (12.000/día, 30/min), Tavily (cuota baja sin clave, 1.000 créditos/mes con clave), Firecrawl (poca cuota sin clave, 1.000 créditos/mes / hasta 500 búsquedas con clave), Exa ($10/mes ~1.400), Brave ($5/mes ~1.000), Jina (10M tokens iniciales ~1.000), Parallel (uso ligero sin clave, $5/mes ~5.000 con clave), Bing (sin cuota fija; uso frecuente puede bloquearse o pedir verificación). En `auto`, 402/429 (o 403 sin clave en Firecrawl) pausa el motor 10 minutos (`QUOTA_COOLDOWN_MS`); tiempo límite por motor 20 s (`timeoutMs`, 1–60 s) y presupuesto total `auto` de 50 s (`AUTO_BUDGET_MS`).
- **Inicio de sesión y permisos**: Exa, Brave, TinyFish, Jina, Naver (`NAVER_CLIENT_ID` + `NAVER_CLIENT_SECRET`) y Kakao (`KAKAO_REST_API_KEY`, solo clave REST API) requieren clave; sin ella se omiten en `auto`. You.com, Parallel, Keenable, Tavily, Firecrawl y Bing funcionan sin clave. Almacenes de solo lectura no permiten guardar claves desde la UI.
- **Actualidad de los datos**: Resultados web en tiempo real de cada proveedor al consultar. Los permisos de cantidad por comando (`createCountGrants`) caducan tras 30 minutos (`COUNT_GRANT_MS`).
- **Funciones no disponibles**: Las líneas `/search`, `/exa` y `/brave` no admiten archivos adjuntos. El botón **Búsqueda** por chat vive solo en memoria (se restablece a `auto` al reiniciar) y no aplica si `web_search` usa otro complemento. Bing falla ante páginas CAPTCHA sin evadirlas. Firecrawl sin clave puede devolver 403 detrás de VPN o proxy. Las líneas `/search off` y `/search on` no llevan pregunta, y el estado desactivado vive solo en memoria: al reiniciar DSH la búsqueda vuelve a activarse.
- **Estado del servicio**: Las cuotas gratuitas y APIs externas pueden cambiar sin previo aviso (Naver prioriza NAVER API HUB y recurre a `openapi.naver.com` ante 401/403 para claves heredadas).
- **Coste**: El complemento es gratuito; el uso gratuito depende de cada proveedor y los cargos adicionales (Exa >10 resultados, Parallel con clave >10 resultados, Firecrawl 2 créditos cada 10 resultados, tokens de Jina) corresponden a tus cuentas.
- **Privacidad y almacenamiento**: Las consultas se envían al motor elegido. Las claves se guardan localmente en DSH (Exa y Brave leen también `~/.dsh/exa-api-key`, `~/.dsh/brave-api-key` y variables de entorno), enmascaradas como `***` en errores y nunca expuestas en `/api/dsh-search/*`. Orden y límites se guardan en el perfil; modos por chat y pausas quedan en memoria.
- **Región e idioma**: Sin límites regionales, aunque Bing y Firecrawl sin clave dependen de la red/IP. La interfaz admite los 9 idiomas de DSH; Bing usa mercado `ko-KR` y búsqueda segura `moderate` por defecto.
- **Red**: Requiere conexión a internet para consultar los motores externos.

## Ajustes

| Clave | Predeterminado | Significado |
|---|---|---|
| `autoOrder` | `exa, brave, you, parallel, keenable, tavily, tinyfish, jina, firecrawl, naver, kakao, bing` | Orden e inclusión en `auto` |
| `count` / `counts` | `10` | Resultados por motor (ajustado a su máximo) |
| `timeoutMs` | `20000` | Límite por motor (ms, 1.000–60.000) |
| `bingMarket` | `'ko-KR'` | Parámetro `mkt` y `Accept-Language` de Bing |
| `safeSearch` | `'moderate'` | Filtro seguro en Brave y Bing (`off`, `moderate`, `strict`) |
| `exa.type` / `exa.snippetChars` | `'auto'` / `400` | Tipo de búsqueda Exa y longitud de extracto (máx. 2.000) |

## Desactivar y desinstalar

- Desactivar: Apaga **Búsqueda** en Complementos de DSH; si `web.searchProvider` apunta a uno de sus motores, cámbialo en **Ajustes → Búsqueda web y obtención**.
- Desinstalar: Ejecuta `./install.sh --remove` o quítalo desde Complementos. Las claves guardadas en DSH o `~/.dsh/exa-api-key` / `~/.dsh/brave-api-key` permanecen hasta borrarse manualmente.
