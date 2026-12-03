# Pacote de idioma coreano

Adiciona o idioma coreano (`ko`) ao DeepSeek Harness (DSH) em Configurações → Geral → Idioma e inclui seletores de fonte para texto, código e terminal. Usa apenas as APIs oficiais de idioma e tema do DSH sem alterar arquivos do aplicativo, dispensando conta, chave ou internet.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Pacote de idioma coreano** na página de plug-ins do DSH.
2. Em **Configurações → Geral → Idioma**, escolha coreano; a janela recarrega automaticamente para aplicar a tradução.
3. Em **Configurações → Geral**, abaixo do tamanho da fonte, selecione fontes instaladas em **Escolher fonte de texto**, **Escolher fonte de código** e **Escolher fonte do terminal**.

## Recursos

| Ação | Detalhes | API / Local |
|---|---|---|
| Registrar idioma coreano | Registra o idioma `ko` e dicionários com base no DSH `0.2.2-rc.5` (macOS). | `ctx.locale.addLanguage`, `ctx.locale.register` |
| Cartões integrados | Envolve `locale.resolveText` para traduzir cartões nativos sem entrada `ko`. | `packages/ko.json` |
| Recarga automática | Recarrega a janela `250 ms` após trocar o idioma em Configurações. | `reloadOnLocaleChange` |
| Seletor de fontes | Detecta por `canvas` as fontes candidatas instaladas (11 de texto, 29 de código/terminal). | **Configurações → Geral** (`order: 12`) |
| Fontes recomendadas iniciais | Na primeira ativação, aplica uma vez `Pretendard`, `D2Coding` e `IBM Plex Mono` se instaladas e no padrão. | `applyRecommended` |
| Fallback monoespaçado coreano | Anexa `D2Coding, NanumGothicCoding` após 24 fontes de código latinas para manter o coreano alinhado no código. | `CODE_FONTS` |
| Seções de detalhes | Exibe **DSH Korean** e **Criador** nos detalhes de `@dsh-korean/*` e preserva quebras de linha. | `plugins.detail.section`, `DETAIL_BREAKS` |

Os dicionários ficam em memória e as fontes escolhidas são gravadas nas configurações de tema do DSH (`ctx.theme.setFontFamily`).

## O que permanece sem tradução

- Barra de menus do macOS, menu da bandeja, janelas de atualização e boas-vindas (dicionário do processo principal)
- Erros brutos do servidor (Host) e descrições de ferramentas
- Identificadores internos (`ui-chat`, `agent-loop`), plug-ins de terceiros, índice do catálogo e saída CLI do `dsh`

## Limitações

- **Quantidade e tamanho**: Avalia 11 candidatas de texto e 29 de código/terminal (5 monoespaçadas coreanas + 24 latinas), exibindo apenas as instaladas neste dispositivo. Dicionários baseados no DSH `0.2.2-rc.5` (macOS).
- **Limites de chamadas**: Não se aplica. Sem serviços externos; usa apenas `locale`, `theme` e `slots` do cliente DSH.
- **Login e permissões**: Não se aplica. Sem conta ou chave; detecção de fontes via largura em `canvas` local (`72 px`).
- **Atualidade dos dados**: Baseado no DSH `0.2.2-rc.5` (macOS). Textos novos ou alterados em versões futuras ficam em inglês até atualização do pacote. Fontes instaladas são verificadas ao abrir Configurações.
- **Recursos indisponíveis**: Não traduz menus do processo principal do macOS, erros/ferramentas brutos do Host, plug-ins externos sem `ko`, índice do mercado nem CLI `dsh`. Não inclui arquivos de fonte; instale-os separadamente.
- **Estado do serviço**: Usa a API de plug-ins sem alterar arquivos do DSH. Mudanças futuras em `locale.resolveText` ou nos slots de tema podem afetar recursos extras mantendo os dicionários principais.
- **Custo**: Gratuito.
- **Privacidade e armazenamento**: Nada é enviado externamente. Fontes ficam no tema do DSH; estado de recomendação fica em `localStorage` (`dsh-korean:font-picker:recommended`) e intervalo de recarga (`3.000 ms`) em `sessionStorage` (`dsh-korean:locale-reload-at`).
- **Região e idioma**: Sem restrições. Adiciona coreano (`ko`); o seletor suporta os 9 idiomas do DSH e a seção de criador suporta 10 idiomas incluindo chinês tradicional.
- **Rede**: Funciona offline.

## Desativar e remover

- Desativar: desligue **Pacote de idioma coreano** em Plug-ins; o DSH volta ao idioma do navegador/SO mantendo as fontes escolhidas.
- Remover: `./install.sh --remove` ou pela página de plug-ins.
