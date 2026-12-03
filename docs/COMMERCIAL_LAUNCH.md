# Experiência comercial do Paroquial

## Diagnóstico

| Prioridade | Evidência e causa | Público e impacto esperado | Resposta |
| --- | --- | --- | --- |
| P0 | A landing exibia três mensalidades, com valores distintos da proposta nova, sem ciclo anual nem Gratuito. | Pároco e secretaria precisam de atendimento para esclarecer orçamento e entrada. | Proposta de cinco planos, valores em centavos e comparação de limites. |
| P0 | A tela de lançamento revisa dados e abre uma conversa. O contrato alternativo exige preço positivo, ciclo mensal e um de três IDs. | Responsável que espera ativação imediata pode abandonar o caminho ou confundir interesse com contratação. | Solicitação explícita de interesse, com plano e ciclo até a revisão, e contratação existente preservada. |
| P0 | A vitrine anterior listava, entre outros, blog, galeria e exportação em PDF como diferenciais. Faltava evidência de disponibilidade comercial por plano. | PASCOM e pároco podem decidir com base em condições que o produto não garante. | Exposição de capacidades propostas com status de lançamento. Recursos existentes aparecem na demonstração, sem atribuição comercial por plano. |
| P1 | A primeira chamada levava à demonstração; faltava entrada para a proposta gratuita e uma jornada institucional própria. | Secretaria encontra o produto, com mais passos até registrar interesse. Diocese recebe o mesmo caminho de uma paróquia. | Solicitação do Gratuito no hero e no fechamento, demonstração como ação secundária e contato institucional próprio. |

O impacto descrito é hipótese de usabilidade. Não há medição de abandono ou conversão.

## Matriz de compatibilidade

| Recurso | Situação e implementação | Limite atual e controle | Proposta Gratuito / Básico / Premium / Pro |
| --- | --- | --- | --- |
| Página pública e identidade | Disponível no código. Portal público, editor de tema, paróquia e conteúdo persistidos; operações administrativas usam escopo da paróquia. | Nenhum corte por plano validado. | Página pública para todos como objetivo; personalização por faixa depende de regras. |
| Agenda e celebrações | Disponível no código. Calendário público/AdminCalendar e módulo events, com persistência e recorrência. | Consulta com teto técnico. Quota mensal por plano não encontrada. | 30 / 120 / 400 / sem teto comercial previsto. Definir contagem de séries e fuso. |
| Igrejas, capelas e mapa | Disponível no código. PublicChurches, editor e módulo churches; integração por configuração. | Quota comercial não encontrada. | 1 Matriz / 10 / 30 / sem teto comercial previsto. Validar regra da Matriz no servidor. |
| Canais oficiais | Disponível no código. AdminChannels e módulo links com persistência por paróquia. | Quota comercial não encontrada. | 3 / 10 / 30 / sem teto comercial previsto. |
| Link in Bio | Seis layouts no registry do frontend e persistência de template na migração 011 da API. | Atribuição por plano não encontrada. | 2 / 4 / 6 / 6. Selecionar modelos permitidos e validar no servidor. |
| Destaques | Editor e página inicial no frontend, módulo highlights e migração visual 012 na API. | Quota de simultaneidade e divisão do editor por plano não encontradas. | 0 / 3 / 10 / 20 ativos. Definir eventos simultâneos, modelos e edição. |
| Métricas | Visualizações e cliques têm coleta e resumo por paróquia. Não foi validado o funcionamento integral em produção. | Graduação comercial de métricas não encontrada. | Definir cortes e retenção antes de publicar como benefícios dos planos. |
| Administração | Painel e autenticação existentes. Não foi validado um ciclo self-service de convite e assentos por plano. | 3 / 5 / 15 usuários não comprovados. | Assentos pagos e permissões avançadas dependem de implementação e teste. |
| Marca, domínio, exportação e suporte prioritário | Diferenciais futuros ou sem comprovação comercial suficiente no código auditado. | Controle por plano não validado. | Avaliar domínio como diferencial do Pro após validar demanda, suporte e operação. |
| Institucional | Conversa comercial disponível. | Portal, operação multiparóquia e relatórios consolidados não confirmados. | Sob consulta. Levantar necessidade antes de assumir escopo. |

Mesmo com os volumes propostos, o Pro ainda carece de um diferencial qualitativo validado. Os limites pagos permanecem sujeitos a teste e operação. O Gratuito exige aplicação real das quotas para entrar em operação.

## Composição e referências

A opção institucional contemporânea favorecia confiança, mas exigia mais ativos aprovados para provar o uso. A opção editorial favorecia leitura e contraste em telas estreitas, com custo baixo ao manter a tipografia. A opção centrada no produto oferecia a prova mais direta e reaproveitava as telas existentes. A entrega combina a última com hierarquia editorial, títulos em Fraunces, interface Manrope e os tokens do Paroquial. Usa imagens reais do ambiente demonstrativo São José, sem atribuir endosso comercial a Itaitinga.

A página segue navegação, proposta de valor e demonstração, exemplos do produto, preços e comparação, Institucional, FAQ, chamada final e links de confiança. A copy nomeia missas, igrejas e canais, explica a diferença entre equivalente mensal e valor anual e identifica o formulário como interesse.

- [WordPress.com](https://wordpress.com/pricing/) usa diferentes ciclos e um acesso explícito ao plano grátis. Aplicação local: ciclo visível e opção grátis independente.
- [Linktree](https://linktr.ee/s/pricing) mostra recomendação editorial, capacidades e contato para contratos customizados. Aplicação local: Premium discreto e Institucional fora da grade.
- [Wix](https://www.wix.com/plans) nomeia o contexto de uso, compara recursos e apresenta FAQ. Aplicação local: descrições por necessidade e comparação por categoria.

## Jornada e prioridades

- Agora: a landing leva a /assinar/interesse com plano e ciclo na URL. O formulário existente em modo de interesse preserva ambos no resumo e na mensagem. O visitante decide se envia a mensagem. O login continua disponível para responsáveis que já têm acesso.
- O fluxo /assinar em modo lançamento continua manual. No modo alternativo, a interface prevê cadastro, verificação de e-mail, dados da paróquia, revisão baseada em cotação, checkout Stripe, confirmação, provisionamento e boas-vindas. A migração 008 representa parte do modelo, mas não foram encontrados os handlers de onboarding, cotação, checkout ou webhook no paroquial-api. O modo mock não comprova integração. Gratuito, anual e upgrade por ciclo não são válidos nesse contrato atual.
- **P0:** consolidar no servidor catálogo versionado, ciclos e disponibilidade. Publicar representação pública derivada. Aplicar quotas nas operações de escrita e em concorrência, com regra de calendário e política de downgrade para conteúdo existente. Provisionar Gratuito após verificação e autorização, com isolamento por paróquia e deduplicação.
- **P1:** implementar ou localizar os handlers do fluxo existente e verificar retomada de conta, associação e upgrade. Validar cotação, assinatura do webhook, vínculo a plano/ciclo/valor e provisionamento idempotente em sandbox. Confirmar as condições de renovação, cancelamento, privacidade e responsáveis antes de oferecer checkout público.
- **P2:** definir métricas de funil com governança de privacidade. O analytics encontrado é voltado aos portais por paróquia, com visualizações e cliques, sem funil comercial validado. Medir desempenho e conversão com baseline em condições equivalentes.

Nenhuma operação financeira é necessária para publicar a vitrine como proposta. A ativação dos CTAs de contratação precisa de confirmação de disponibilidade no backend.
