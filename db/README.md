# Migrações do Paroquial

A migração `001` do tema já está aplicada no Neon. As propostas `002` a `009` estão preparadas para revisão. Cada uma cria somente tabelas ou índices novos em uma transação. Nenhuma delas carrega dados de demonstração.

| Migração | Dados cobertos | Pré-requisito |
| --- | --- | --- |
| `002_parishes.sql` | Cadastro, contato, fuso, capa, atalhos e horários de confissão | Nenhum |
| `003_parish_links.sql` | Canais oficiais, configuração visual, ordenação, visibilidade e totais de cliques por dia | `002` |
| `004_parish_content.sql` | Igrejas, capelas, comunidades e destaques do site | `002` |
| `005_parish_calendar.sql` | Agenda com séries semanais e mensais, além de referência para a liturgia diária | `002` |
| `006_parish_access.sql` | Identidade de usuários e vínculo administrativo com cada paróquia | `002` |
| `007_subscription_requests.sql` | Solicitações recebidas via WhatsApp e acompanhamento do atendimento | `002` |
| `008_billing_and_onboarding.sql` | Cadastro guiado, documentos legais versionados, aceite e assinaturas do futuro fluxo de pagamento | `002` e `006` |
| `009_links_page_templates.sql` | Modelos da página de links: coluna `parishes.links_page` e, em `parish_links`, descrição, destaque e imagem | `002` e `003` |

## Modelos da página de links (`009`)

A migração só acrescenta colunas. `parishes.links_page` fica `NULL` nas paróquias existentes, e `NULL` significa "mantenha o modelo Institucional que a página já usava". O `DEFAULT` com o modelo Clássico vale apenas para paróquias inseridas depois, então novas paróquias começam no Clássico sem tocar nas antigas. Em `parish_links`, `description`, `image_url` e `is_featured` são opcionais e não alteram a ordenação nem os modelos de botão (`variant`) já escolhidos. Trocar de modelo só reescreve `links_page`; nenhum canal é apagado. Aplique primeiro numa branch de teste do Neon.

## Integração posterior

- A API resolve o `tenantSlug` da rota em `parishes.id`. Antes de gravar ou ler dados administrativos, verifica o acesso da sessão à paróquia. Leituras públicas filtram os canais visíveis. A reordenação usa uma transação e desempata pela chave do registro.
- O tema já publicado continua em `parish_themes`, identificado pelo slug. Depois de cadastrar as paróquias reais, será possível avaliar a associação dos temas existentes ao cadastro. As tabelas desta proposta não exigem alterar os temas atuais.
- A API mantém os nomes e tipos já usados pelo frontend ao converter os registros. Para igrejas sem localização, o banco usa duas coordenadas nulas e a API converte para a convenção acordada com o frontend. Para agenda, a API expande recorrências por intervalo usando a hora local e o fuso cadastrado. Os IDs da demonstração não são importados.
- Datas `updated_at` recebem o valor inicial do banco. A API deve atualizá-las na mesma operação que modifica o registro. Alterações de perfil e da lista de horários devem ocorrer juntas, em uma transação.
- A tabela de cliques guarda totais por dia e canal. O frontend ainda simula esse registro. Para liturgia, a origem dos dados ainda precisa ser definida. Buscas de endereço continuam consultando o serviço de geocodificação.
- Receber solicitações no WhatsApp continua sendo o fluxo atual. Uma futura integração deve cadastrar a solicitação depois que a mensagem for recebida, por um operador ou por integração autorizada. As migrações de acesso e cobrança não ativam serviços de autenticação nem de pagamento.

O procedimento atual `npm run db:migrate` continua restrito à migração `001`. Aplique as novas migrações somente depois da revisão, primeiro numa branch de teste do Neon. A aplicação só passará a ler ou escrever nas tabelas novas quando as APIs correspondentes forem implementadas.
