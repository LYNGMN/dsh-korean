# Dicas de skills

Exibe dicas cinzas após `/skill` na entrada de texto e completa opções com Tab / →, alinha as descrições do menu ao idioma do DSH, troca o prefixo repetido "somente usuário" pela marcação "chamável por IA" apenas nas skills que a IA também pode invocar, permite buscar skills por palavras-chave nas descrições e adiciona `/skill-hints` e cópia rápida na saída de comandos. Opera apenas em pastas locais (`~/.dsh/skills`, `~/.agents/skills`) e com script local.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Dicas de skills** na página de plug-ins do DSH.
2. Digite `/nome-da-skill` para ver a dica cinza `argument-hint` (no idioma coreano do DSH); digite o início de uma opção e pressione **Tab** ou **→** para completar com um espaço.
3. No menu `/`, digite palavras-chave em coreano, 2+ consoantes iniciais coreanas ou 2+ caracteres alfanuméricos em inglês para buscar também nas descrições curtas.
4. Execute `/skill-hints` para verificar o estado ou `/skill-hints sync` para sincronizar imediatamente.

## Recursos

| Ação | Detalhes | Ferramenta / Caminho |
|---|---|---|
| Dica cinza e preenchimento | Mostra `argument-hint` traduzido nos 9 idiomas do DSH e preenche opções `--` e subcomandos com **Tab** / **→**. | `--dsh-composer-hint`, `paste` sintético |
| Sincronização e aviso | Executa `~/.agents/bin/dsh-sync-skills --apply` ao iniciar e ao trocar idioma, exibindo aviso de reinício se houver mudanças. | `sync.js`, `/api/dsh-skill-hints` |
| Selo IA e resumos | Remove "somente usuário · " em 9 idiomas e exibe resumos curtos traduzidos (`translations` e 6 skills integradas) sem alterar os arquivos `SKILL.md`. | `SKILL_ROW`, `skill-hints.json` |
| Busca por descrição | Busca nas descrições do menu `/` por coreano, termos não ASCII (CJK, cirílico, acentuados) ou 2+ caracteres ASCII. | `installSkillSearch` |
| Comando de status e sync | Mostra idioma, contagem de skills, resumos em falta (até 20 nomes) e estado de sincronização. | `/skill-hints`, `/skill-hints sync` |
| Copiar saída de comando | Adiciona botão **Copiar** em caixas expandidas de saída de comandos `/` (exceto pré-visualização de arquivos). | `installCommandCopy` |

Arquivos em disco só são alterados quando `~/.agents/bin/dsh-sync-skills --apply` reescreve `~/.dsh/skills/*.md`; os arquivos `SKILL.md` originais e descrições lidas pela IA permanecem intactos.

## Limitações

- **Quantidade e tamanho**: Cache do host de `2.000 ms`; cache de busca no cliente com limite de `2.000` entradas. `/skill-hints` lista até `20` nomes sem resumo. Timeout do script de `30 s` (`30.000 ms`) e atualização ao focar janela limitada a `5 s` (`5.000 ms`).
- **Limites de chamadas**: Não se aplica. Sem serviços externos; lê apenas arquivos locais e `/api/dsh-skill-hints`.
- **Login e permissões**: Não exige conta nem chave. A sincronização automática requer `~/.agents/bin/dsh-sync-skills` executável (`X_OK`).
- **Atualidade dos dados**: As dicas refletem arquivos locais em até 2 s; após reescrever wrappers, é preciso encerrar completamente o DSH (`⌘Q`) e reabri-lo para atualizar o menu `/`.
- **Recursos indisponíveis**: Skills sem entrada `translations[locale]` em `skill-hints.json` mantêm a descrição original de `SKILL.md`. O autocompletar preenche apenas opções/subcomandos em inglês minúsculo dentro de `[…]` (nunca marcadores) e repassa **Tab** / **→** se o menu estiver aberto, o IME estiver compondo ou o cursor não estiver no fim. Pula a sincronização automática se `dsh-sync-skills` não existir.
- **Estado do serviço**: A sincronização em disco depende de `~/.dsh/skills/*.md`, enquanto os resumos e dicas do menu `/` alternam em tempo real via `/api/dsh-skill-hints`. Revalidar após atualizações do DSH.
- **Custo**: Gratuito.
- **Privacidade e armazenamento**: Nada é enviado externamente. Lê localmente `~/.dsh/skills`, `~/.agents/skills` e `~/.agents/skill-hints.json`; o fechamento do aviso fica apenas em `sessionStorage` (`dsh-skill-hints:restart-dismissed`).
- **Região e idioma**: Sem restrições. `/skill-hints`, aviso, botão copiar, selo IA, 6 skills integradas e resumos/dicas de `skill-hints.json` suportam todos os 9 idiomas do DSH (`ko`, `en`, `zh`, `ja`, `es`, `fr`, `de`, `ru`, `pt`).
- **Rede**: Funciona offline.

## Configurações e caminhos

- Rota do host: `GET /api/dsh-skill-hints` (`locale`, `hints`, `labels`, `aiAlso`, `restart`)
- Caminhos lidos: `~/.dsh/skills`, `~/.agents/skills`, `~/.agents/skill-hints.json`, `~/.agents/bin/dsh-sync-skills`

## Desativar e remover

- Desativar: desligue **Dicas de skills** em Plug-ins para remover dicas, avisos e botões de cópia e restaurar os rótulos originais.
- Remover: `./install.sh --remove` ou pela página de plug-ins.
