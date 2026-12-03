# Análise desativada

O DSH Desktop acrescenta um ID do dispositivo, um ID da conta, a versão do app e dados do sistema operacional, da CPU e da memória aos eventos da interface (abrir o app, botão de enviar, troca de modelo, cliques em menus e botões de plug-ins etc.) e os envia ao coletor da DeepSeek. O app não tem nenhuma configuração para desligar isso. Este plug-in desativa as duas linhas de configuração do DSH que fazem esse trabalho.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ao instalar o kit com `./install.sh`, este plug-in é instalado junto e fica ativado.
2. Feche o DSH por completo (⌘Q) e abra de novo. As linhas de configuração são definidas na inicialização.
3. Para voltar a enviar a análise, desative o cartão **Análise desativada** na tela de plug-ins e reinicie o DSH.

## Recursos

| Linha desativada | O que fazia |
|---|---|
| `product-analytics` (`@deepseek-ai/dsh-client-product-analytics`) | Coleta eventos da interface com ID do dispositivo, ID da conta, versão do app, nome e versão do sistema, modelo e núcleos da CPU e tamanho da memória. Também guarda uma cópia limpa do que você digita no campo de instalação de plug-ins. |
| `desktop-product-telemetry` (`@deepseek-ai/dsh-host-product-telemetry-otel`) | Agrupa os eventos a cada 30 segundos e os envia para `https://dsh-otel-collector.deepseeksvc.com/v1/logs`. |

Na configuração padrão do DSH, as duas linhas só ficam ativas no perfil `desktop`. Este plug-in apenas sobrescreve `disabled: true` nas duas linhas e não mexe em nenhum outro valor. Todo o código de interface do DSH que as usa já lida com a ausência de análise, então o app continua igual.

## Limitações

- **Quantidade e tamanho**: Desativa duas linhas de configuração do DSH. Não acrescenta recursos nem armazenamento.
- **Limites de chamadas**: Não se aplica. O plug-in não envia requisições.
- **Login e permissões**: Não são necessários. As duas linhas só ficam ativas no perfil `desktop`, então os outros perfis não mudam.
- **Atualidade dos dados**: O envio para depois de reiniciar o DSH. O que já foi enviado fica nos servidores da DeepSeek e este plug-in não pode apagar.
- **Recursos não suportados**: Não desativa o envio de registros de sessão (`session-telemetry-otel`), porque por padrão o DSH só envia uma conversa quando você mesmo manda feedback (`FEEDBACK_ONLY`). As requisições de que o DSH precisa para funcionar, como chamadas ao modelo, login na conta e verificação de atualizações, continuam iguais. Os novos envios das prévias do DSH 0.2.3 (como recomendações personalizadas) ainda não são cobertos.
- **Status do serviço**: Ajustado aos nomes de linha do DSH 0.2.2-rc.5. Se uma versão nova os renomear, o plug-in pode deixar de ter efeito. Os testes do kit comparam os nomes com o arquivo original.
- **Custo**: Gratuito.
- **Privacidade e armazenamento**: O plug-in não guarda nem envia nada.
- **Região e idioma**: Sem limites.
- **Rede**: Não é necessária. Reduz as requisições ao coletor.

## Desativar e remover

- Desativar por enquanto: desative **Análise desativada** na tela de plug-ins e reinicie o DSH. A análise volta ao padrão do DSH.
- Remover: execute `./install.sh --remove` ou remova na tela de plug-ins.
