# Espaço móvel

Acompanhe sessões do DSH, envie mensagens, responda a aprovações e perguntas e revise alterações de código por um aplicativo web instalável (PWA) no celular. O gateway escuta apenas em `127.0.0.1:3090` e utiliza Cloudflare Tunnel e Cloudflare Access para acesso remoto.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Espaço móvel** na página de plug-ins do DSH.
2. Instale o `cloudflared` no Mac e crie um túnel e um aplicativo Cloudflare Access (veja o [guia do Cloudflare](setup-cloudflare.en.md)).
3. Execute o assistente na pasta do kit para salvar URL do celular, domínio da equipe Access, tag AUD, e-mails permitidos e token do túnel:
   ```bash
   node plugins/handheld/scripts/configure.mjs
   ```
4. Reinicie o DSH Desktop.
5. Abra `https://<seu-dominio>/h/` no navegador do celular, entre via Access e adicione à Tela de Início.
6. Abra pelo ícone da Tela de Início e ative as notificações em Configurações.

## Recursos

| Ação | Detalhes | Rota / Recurso |
|---|---|---|
| Sessões e espaços | Ver sessões e espaços de trabalho, criar novas sessões ou ramificar (`fork`) a partir de uma mensagem. | `/h/`, `/h/api/sessions`, `/h/api/workspaces` |
| Chat ao vivo | Ver respostas em streaming, raciocínio e ferramentas; enviar em fila ou imediatamente (`steer`). | `/h/live`, `/h/api/sessions/:id/prompt` |
| Fila e controle | Editar, remover ou priorizar mensagens na fila e cancelar execuções ativas. | `/h/api/sessions/:id/queue/:itemId`, `cancel` |
| Aprovações e perguntas | Permitir, negar ou responder manualmente a pedidos e revisões de plano (sem aprovação automática). | `/h/api/pending/:id` |
| Notificações Web Push | Envia alertas VAPID (`ES256`) para aprovações, perguntas, planos e fim de turno (até 20 dispositivos). | `/h/api/push/*` |
| Diffs, docs e etapas Git | Ver diffs por turno/ferramenta, arquivos Markdown (`.md`/`.markdown`) do espaço, checklists e etapas Git somente leitura. | `DiffSheet`, `document`, `stages` |
| Comandos, modelos e subagentes | Listar e executar comandos `/`, trocar modelo, entrada por voz do navegador e leitura de subagentes. | `commands`, `model`, `subagents` |

Operações de escrita ocorrem apenas ao enviar mensagens, editar a fila, cancelar execuções, trocar modelo ou responder a aprovações/perguntas; etapas Git, documentos e subagentes são somente leitura.

## Limitações

- **Quantidade e tamanho**: Mensagens e comandos até 100.000 caracteres; corpo da API até 256 KiB; quadros WebSocket até 64 KiB (divididos se maiores); cache de sessão de 512 KiB. Histórico carrega 20 mensagens por página (30 de histórico de trabalho, 100 por varredura de plano), Markdown até 512 KiB e etapas Git até 40 repositórios, 20 commits e 30 arquivos pendentes. Até 4 sessões monitoradas ao vivo por conexão (30 feeds ociosos, 200 no total) e 20 assinaturas push.
- **Limites de chamadas**: Sem cota própria do plug-in, sujeito à duração de sessão do Cloudflare Tunnel/Access (24 h recomendadas) e aos limites de push dos navegadores (Apple, Google, Mozilla, Microsoft). Chaves públicas Access atualizam no mínimo a cada 30 s e expiram em 1 h.
- **Login e permissões**: Requer conta Cloudflare, domínio conectado e login no Access (`teamDomain`, `audience`, `allowedEmails`). Sem Access configurado, todas as requisições externas são recusadas.
- **Atualidade dos dados**: Sessões, mensagens, fila e aprovações sincronizam em tempo real via WebSocket. Etapas Git são lidas sob demanda com cache de 30 s para PR, 60 s para branch base e 10 s para repositórios.
- **Recursos indisponíveis**: Não envia anexos de imagem/arquivo pelo celular; subagentes são somente leitura; não abre arquivos fora do espaço nem outros formatos além de Markdown; sem `git push`, `merge` ou deploy direto; não altera configurações do DSH. No iOS exige iOS 16.4+ e abertura pelo app na Tela de Início do Safari.
- **Estado do serviço**: O DSH Desktop precisa permanecer aberto e conectado no Mac. Revalidar após atualizações do DSH ou `cloudflared`.
- **Custo**: O plug-in é gratuito. Acesso remoto exige domínio próprio e conta Cloudflare (plano gratuito ou pago).
- **Privacidade e armazenamento**: Conversas e código permanecem no DSH local; o tráfego remoto passa apenas pelo seu Cloudflare Tunnel e Access. Configurações (`config.json`, `settings.json`), chaves VAPID (`vapid.json`), assinaturas (`subscriptions.json`) e `tunnel-token` ficam com permissão `0600` (pasta `0700`) em `~/.dsh/dsh-handheld/` (ou `$DSH_HOME/dsh-handheld/`). Rascunhos e preferências ficam no navegador móvel.
- **Região e idioma**: Sem restrições regionais. O cartão do plug-in suporta 9 idiomas; o app móvel e notificações suportam 10 idiomas (português, inglês, coreano, japonês, chinês simplificado e tradicional, espanhol, francês, alemão, russo).
- **Rede**: Exige internet no Mac e no celular para acesso remoto, autenticação Access e entrega de Web Push.

## Configuração e conexão

| Item | Caminho / Padrão | Detalhes |
|---|---|---|
| Gateway | `127.0.0.1:3090` (rota `/h/`) | Gateway HTTP e WebSocket apenas local |
| Pasta de dados | `~/.dsh/dsh-handheld/` (`$DSH_HOME/dsh-handheld/`) | Armazena `config.json`, `settings.json`, `vapid.json`, `subscriptions.json`, `tunnel-token` |
| `scripts/configure.mjs` | `--origin`, `--team`, `--aud`, `--emails` | Assistente de configuração Cloudflare Tunnel e Access |

## Desativar e remover

- Desligar apenas o acesso remoto: defina `"tunnel": false` em `~/.dsh/dsh-handheld/config.json` e reinicie o DSH Desktop, ou apague o túnel no Cloudflare.
- Desativar ou remover: desligue **Espaço móvel** na página de plug-ins ou execute `./install.sh --remove`; apague `~/.dsh/dsh-handheld/` manualmente se não precisar mais.
