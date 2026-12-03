# Busca

Conecta 12 mecanismos de busca na web (Exa, Brave, Naver, Kakao Daum, You.com, Parallel, Keenable, Tavily, TinyFish, Jina, Firecrawl e Bing) ao DSH, adiciona a **Busca automática** (`auto`) na ordem definida, modos combinados para a Coreia (`korea`, `korea-group`, `korea-seq`), o grupo Busca no menu `/` (`/search`, `/exa`, `/brave`) e um botão **Busca** por conversa.

Não é um plug-in oficial de Exa, Brave ou da DeepSeek.

## Como usar

1. Ative **Busca** na página de plug-ins do DSH.
2. Na página do plug-in, escolha o mecanismo padrão (`auto`), defina **Ordem automática dos mecanismos** e informe chaves de API e **Resultados por busca** (vale a partir da próxima busca sem reiniciar).
3. Envie perguntas normalmente no chat ou escolha `/search`, `/exa` ou `/brave` no grupo Busca do menu `/` para definir motor e quantidade apenas naquela solicitação.
4. Clique no botão **Busca** abaixo do campo de entrada para fixar um motor ou desativar a busca somente nessa conversa (volta para `auto` ao reiniciar). Você também pode digitar `/search off` para tirar as ferramentas de busca dessa conversa, `/search on` para devolvê-las, e `/search` com um espaço e Enter para ver o estado.

Exemplos de comandos:

- `/search ko Seoul weather` — busca no Naver e Kakao juntos (resultados em comum primeiro)
- `/search naver 30 Seoul weather` — busca até 30 resultados no Naver só desta vez
- `/search exa max Seoul weather` — busca no Exa com o máximo permitido (100)
- `/exa Seoul weather` · `/brave 10 Seoul weather` — busca direta no Exa ou Brave
- `/search off` · `/search on` — tirar ou devolver as ferramentas de busca nesta conversa (`/search`, um espaço e Enter mostram o estado)

## Recursos

| Ação | Detalhes | Ferramentas e comandos |
|---|---|---|
| Busca automática | Testa os motores marcados na **Ordem automática** e avança em falhas, resultados vazios ou limites (402/429); pula motores que exigem chave ausente. | `web_search` (`auto` padrão) / `/search auto` |
| 12 motores individuais | Suporta 6 motores com uso sem chave (`you`, `parallel`, `keenable`, `tavily`, `firecrawl`, `bing`) e 6 com chave obrigatória (`exa`, `brave`, `tinyfish`, `jina`, `naver`, `kakao`). | `engine_search`, `exa_search`, `brave_search` |
| Modos Coreia combinados | Naver + Kakao juntos priorizando páginas em comum (`korea`/`ko`), agrupados por motor (`korea-group`/`ko-group`) ou em sequência (`korea-seq`/`ko-seq`). | `/search ko`, `/search ko-group`, `/search ko-seq` |
| Linhas `/` pontuais | Define motor e quantidade (`1`–`100` ou `max`) para um envio e recolhe em um chip `Busca · motor`. | `/search`, `/exa`, `/brave` |
| Seletor por conversa | Fixa um motor para `web_search` ou desativa ferramentas de busca mantendo `web_fetch` ativo. | Botão **Busca** do editor, `/search off`, `/search on`, `/search` (estado) |

Envia consultas apenas aos mecanismos externos selecionados e armazena ordem, quantidades e chaves localmente no DSH.

## Limitações

- **Quantidade e tamanho**: Padrão de 10 resultados (`DEFAULT_COUNT: 10`); comandos aceitam `1`–`100` ou `max`, limitados ao máximo de cada motor: 100 para Exa, Naver, Firecrawl e You.com com chave; 50 para Kakao, Keenable e You.com sem chave; 20 para Brave, Tavily, Jina e Parallel com chave; 10 para TinyFish, Bing e Parallel sem chave (fixo). Trechos do Exa têm padrão de 400 caracteres (máx. 2.000). Argumentos limitados a 4.000 caracteres (`MAX_ARGS`).
- **Limites de chamadas**: You.com (100/dia sem chave, ~20.000 em 60 dias com chave), Keenable (1.000/h por IP sem chave, 100.000/mês com chave), Naver (25.000/dia), Kakao (30.000/dia), TinyFish (12.000/dia, 30/min), Tavily (limite baixo sem chave, 1.000 créditos/mês com chave), Firecrawl (limite baixo por IP sem chave, 1.000 créditos/mês / até 500 buscas com chave), Exa ($10/mês ~1.400), Brave ($5/mês ~1.000), Jina (10M tokens iniciais ~1.000), Parallel (uso leve sem chave, $5/mês ~5.000 com chave), Bing (sem cota fixa; uso frequente pode sofrer bloqueio ou verificação humana). No modo `auto`, erros 402/429 (ou 403 do Firecrawl sem chave) pausam o motor por 10 minutos (`QUOTA_COOLDOWN_MS`); timeout de 20 s por motor (`timeoutMs`, 1–60 s) e orçamento total `auto` de 50 s (`AUTO_BUDGET_MS`).
- **Login e permissões**: Exa, Brave, TinyFish, Jina, Naver (`NAVER_CLIENT_ID` + `NAVER_CLIENT_SECRET`) e Kakao (`KAKAO_REST_API_KEY`, apenas chave REST API) exigem chave e são pulados no `auto` sem ela. You.com, Parallel, Keenable, Tavily, Firecrawl e Bing funcionam sem chave. Cofres somente leitura não permitem salvar chaves pela interface.
- **Atualidade dos dados**: Resultados web em tempo real obtidos na consulta. Permissões de quantidade por comando (`createCountGrants`) duram 30 minutos (`COUNT_GRANT_MS`).
- **Recursos indisponíveis**: Linhas `/search`, `/exa` e `/brave` não aceitam anexos. O estado do botão **Busca** por conversa fica apenas em memória (volta a `auto` ao reiniciar) e não se aplica se `web_search` usar outro plug-in. Páginas CAPTCHA do Bing retornam erro sem contorno. Firecrawl sem chave pode receber 403 atrás de VPN ou proxy. As linhas `/search off` e `/search on` não levam pergunta, e o estado desativado fica só em memória: ao reiniciar o DSH a busca volta a ficar ativa.
- **Estado do serviço**: Cotas gratuitas e APIs dos provedores podem mudar sem aviso (Naver tenta NAVER API HUB primeiro e usa `openapi.naver.com` em 401/403 para chaves antigas).
- **Custo**: Plug-in gratuito; camadas gratuitas não têm custo, mas cobranças extras (Exa >10 resultados, Parallel com chave >10, Firecrawl 2 créditos a cada 10 resultados, tokens Jina) aplicam-se às suas contas.
- **Privacidade e armazenamento**: As buscas são enviadas aos motores escolhidos. Chaves ficam locais no cofre DSH (Exa e Brave também leem `~/.dsh/exa-api-key`, `~/.dsh/brave-api-key` e variáveis de ambiente), mascaradas como `***` em erros e nunca retornadas por `/api/dsh-search/*`. Ordem e limites ficam no perfil; modos por conversa e pausas ficam só em memória.
- **Região e idioma**: Sem restrições regionais, embora Firecrawl sem chave e Bing dependam de rede/IP. Interface nos 9 idiomas do DSH; mercado padrão do Bing `ko-KR`, filtro `moderate`.
- **Rede**: Exige internet para consultar os mecanismos externos; buscas falham offline.

## Configurações

| Chave | Padrão | Significado |
|---|---|---|
| `autoOrder` | `exa, brave, you, parallel, keenable, tavily, tinyfish, jina, firecrawl, naver, kakao, bing` | Ordem e seleção do `auto` |
| `count` / `counts` | `10` | Quantidade padrão de resultados por motor |
| `timeoutMs` | `20000` | Tempo limite por motor (ms, 1.000–60.000) |
| `bingMarket` | `'ko-KR'` | Parâmetro `mkt` e `Accept-Language` do Bing |
| `safeSearch` | `'moderate'` | Filtro seguro no Brave e Bing (`off`, `moderate`, `strict`) |
| `exa.type` / `exa.snippetChars` | `'auto'` / `400` | Tipo de busca Exa e tamanho de destaque (máx. 2.000) |

## Desativar e remover

- Desativar: Desligue **Busca** na página de plug-ins do DSH; se `web.searchProvider` apontar para um motor deste plug-in, altere em **Configurações → Busca na web e obtenção**.
- Remover: Execute `./install.sh --remove` ou remova pela página de plug-ins. Chaves salvas no cofre ou em `~/.dsh/exa-api-key` / `~/.dsh/brave-api-key` permanecem até remoção manual.
