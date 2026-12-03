# Escrita em coreano

Adiciona a habilidade `korean-natural-writing` à lista de habilidades do DSH. Ela escreve e revisa textos em coreano para leitores, como posts de blog, documentos de trabalho, publicações em redes sociais e e-mails. Mantém o sentido e o tom do original e corta apenas traduções literais, enfeites e estruturas repetitivas.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ao instalar o kit com `./install.sh`, este plug-in também é instalado e ativado. Feche o DSH por completo (⌘Q) e abra de novo; a habilidade aparece na lista.
2. Peça no chat, por exemplo, "deixe este texto mais natural" ou "tire a tradução literal", e o agente lê e segue a habilidade.
3. Para chamar diretamente, digite `/korean-natural-writing` na caixa de entrada e anexe o texto ou arquivo.
4. Você recebe só o texto revisado, sem comentários. Peça os motivos ou uma comparação antes/depois se quiser.

## O que faz

| Função | O que faz | Onde |
|---|---|---|
| Escrever | Confirma tema, leitor e tom; sem indicação, usa um coreano educado e simples. | Pedido no chat, `/korean-natural-writing` |
| Revisar | Mantém fatos, números, datas, nomes próprios, links, citações e código, e corrige sintagmas nominais longos, passivas duplas, conclusões prontas e advérbios copiados do inglês. Desfaz mudanças que alteram o sentido. | Texto colado, texto indicado no chat, um arquivo |
| Exemplos e casos | Em caso de dúvida, lê os exemplos (`references/examples.md`) e casos de verificação (`references/validation-cases.md`) incluídos. | Dentro da habilidade |
| Sua cópia primeiro | Se você tiver uma habilidade com o mesmo nome em `~/.dsh/skills` ou `~/.agents/skills`, o DSH usa a sua e esta cópia não é registrada. Habilidades em `.dsh/skills` ou `.agents/skills` de um espaço de trabalho já têm prioridade no DSH. | Ao iniciar o DSH |

## Limitações

- **Quantidade e tamanho**: Uma habilidade (corpo de 49 linhas e três arquivos de referência). Ao chamá-la, esse texto entra no contexto da conversa.
- **Limites de chamadas**: O plug-in não envia solicitações. A escrita é feita pelo modelo escolhido no DSH, então valem os limites dele.
- **Login e permissões**: O plug-in não precisa. Chamar um modelo exige login no DSH ou uma chave de API. Editar arquivos passa pela aprovação de escrita do DSH.
- **Atualidade dos dados**: As diretrizes foram escritas a partir de material verificado em 2026-09-16. Não acompanham sozinhas mudanças na ortografia ou nos dicionários coreanos.
- **Não suportado**: Não indica se um texto foi escrito por uma pessoa nem garante passar em detectores de IA. Não se aplica sozinha a revisões só de ortografia, perguntas gerais ou mudanças de código. O modo de precisão com várias passagens para textos longos não está incluído. Trata apenas textos em coreano.
- **Status do serviço**: Depende do registro de habilidades do DSH (`skills`), verificado no DSH 0.2.2-rc.5. Se o DSH mudar essa função, a habilidade pode não aparecer; o log do DSH mostrará um aviso `[dsh-korean-writing]`.
- **Custo**: O plug-in é gratuito. O uso do modelo segue a tarifa do modelo usado no DSH.
- **Privacidade e armazenamento**: O plug-in não guarda nem envia nada. O texto a revisar vai para o modelo do DSH como o resto da conversa. Para textos sensíveis, confira antes a política de dados do provedor do modelo.
- **Região e idioma**: Sem limites regionais. Só textos em coreano, e a habilidade é escrita em coreano. O cartão e esta página seguem o idioma do DSH (9 idiomas).
- **Rede**: O plug-in funciona offline. O DSH só precisa de internet para chamar o modelo.

## Desativar ou remover

- Desativar por enquanto: desligue **Escrita em coreano** na tela de plug-ins do DSH e reinicie o DSH.
- Remover: `./install.sh --remove`, ou remova na tela de plug-ins.
