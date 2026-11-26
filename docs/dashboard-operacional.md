# Dashboard operacional

A tela inicial administrativa reúne Hoje, Precisa de atenção, Próximos dias e Comunicação no site. Usa o tema da paróquia, uma única ação principal identificada como Novo evento e listas com ações contextuais.

## Dados e regras

- `useDashboardData` reaproveita as chaves de cache de paróquia, igrejas, eventos, destaques e canais. A consulta de eventos cobre ontem até hoje + 7 dias; o intervalo é inclusivo. O relógio de 30 segundos só recalcula estados locais. A política global de cache e de atualização ao recuperar o foco permanece em vigor.
- Hoje mostra até cinco atividades, com horários encerrados recolhidos quando ainda há programação em andamento ou por vir. Atividades de dia inteiro e que atravessam a meia-noite são consideradas.
- Próximos dias mostra até cinco ocorrências futuras independentemente da programação de hoje. A contagem é de ocorrências, não de séries cadastradas.
- A atenção vem de dados efetivamente disponíveis: atividade próxima sem local, WhatsApp indisponível, ausência de igrejas/endereço e oportunidades de completar fotos. Agenda vazia é um estado informativo. A foto automática de uma igreja conta como capa válida.
- Uma atividade de hoje sem local é destacada antes da agenda. O mesmo aviso não é repetido na lista de atenção. Erros de fontes individuais produzem verificação parcial, preservando as outras áreas.
- Destaques são apresentados na ordem do site, sem inventar datas de publicação, vencimento ou estados de rascunho. Canais mostram a quantidade ativa, sem alegar volume de atendimento.

## Navegação contextual

- `calendario?date=YYYY-MM-DD&event=<occurrenceId>` abre a ocorrência no editor existente. O identificador é consumido da URL após a abertura; links desatualizados apresentam uma orientação e mantêm a agenda acessível. A edição de uma série continua usando `sourceId`.
- `paroquia/dados?field=telefone` e `?field=endereco` focalizam o campo indicado após o carregamento.
- `paroquia/igrejas?church=<id>` abre o cadastro com as opções de apresentação expandidas.
- `site/destaques?highlight=<id>` abre o destaque correspondente.
- As proteções existentes contra descarte e as ações de criação com `action=new` permanecem em vigor.

## Eventos persistentes

O repositório `paroquial-api` inclui o módulo de eventos e a migração `005_parish_calendar.sql`. A API mantém os contratos GET público/admin, POST, PUT e DELETE já utilizados pelo frontend, com recorrência semanal/mensal, isolamento por paróquia e horários locais sem deslocamento UTC. Consultas aceitam de 1 a 93 dias inclusivos e incluem eventos que sobrepõem a janela.

A ativação em hospedagem continua optativa: `VITE_PAROQUIAL_API_EVENTS=true`, junto de `VITE_PAROQUIAL_API_TENANT` e `PAROQUIAL_API_ORIGIN`. A flag adiciona os rewrites e retira essas rotas da simulação do navegador no modo de lançamento. Deve ser ativada somente depois de migrar e validar a API no ambiente escolhido. O servidor Vite local continua usando os dados de demonstração. Nenhuma migração em banco real nem implantação é feita pela implementação da interface.

Os totais diários de cliques já registrados pela API ainda não possuem endpoint de leitura. Não são exibidos no dashboard. Histórico de alterações, usuários atendidos, presença e métricas financeiras também não são inferidos de dados de conteúdo.

## Verificação

- Regras: capa automática, fontes ausentes, prioridades, agenda vazia, atividades simultâneas, futuras, de dia inteiro e que atravessam a meia-noite.
- Interface: links para a ocorrência correta, estados parciais, resumo de comunicação e ação principal com rótulo no mobile.
- Backend: persistência, autenticação, isolamento, recorrência, limites de consulta e validação, em PostgreSQL isolado de testes.
- Responsividade: 320, 390, 768, 1024 e 1440 px; conferir foco, teclado e ausência de conteúdo encoberto ao chegar ao fim da página.
