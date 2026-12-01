# Prompt para criar o backend `paroquial-api`

Trabalhe como engenheiro backend sênior. Crie **`paroquial-api`**, um projeto NestJS em TypeScript com repositório Git e deploy próprios. A aplicação React existente, **`paroquial-web`**, deve continuar em seu próprio repositório. Use este documento como especificação de todo o backend. Implemente os módulos ativos em fases, começando por **Paróquias e Canais oficiais (Links)**. Mantenha os contratos de autenticação e pagamento futuros documentados e só os habilite depois que os provedores e as regras forem definidos.

## Contexto e fontes

- O frontend usa React, Vite, TypeScript, React Query, React Router e MSW para dados de demonstração. A produção roda na Vercel e já usa Neon PostgreSQL para **Tema e cores**.
- A versão pública de lançamento usa login administrativo com sessão assinada na Vercel e envia solicitações de assinatura pelo WhatsApp. O checkout, o cadastro guiado com confirmação de e-mail e a recuperação de senha pertencem ao fluxo demonstrativo ou futuro.
- Se o frontend estiver disponível em `../paroquial-web`, consulte `src/shared/api/`, `src/features/auth/auth.api.ts`, `src/features/auth/RequireAdmin.tsx`, `api/launch-session.js`, `api/parish-theme.ts`, `src/shared/launchMode.ts` e `src/mocks/handlers/`. Para o banco, leia `db/README.md` e `db/migrations/001` a `008` pelos nomes completos no diretório. Os mocks servem para entender comportamento, formatos e erros.
- As migrações `002` a `008` foram preparadas para revisão e podem existir apenas no workspace do frontend. Verifique a presença dos arquivos em vez de presumir que estão no GitHub. Se não tiver acesso ao frontend local, use os contratos deste documento para planejar e solicite ou obtenha os SQLs de referência antes de adotar um esquema definitivo. Registre divergências e trate os contratos confirmados do frontend como fonte de verdade.

## Arquitetura do backend

1. Use NestJS com módulos `Database`, `Auth`, `Parishes`, `Links`, `Churches`, `Highlights`, `Events`, `Liturgy`, `Themes`, `Memberships`, `SubscriptionRequests`, `Onboarding`, `Billing`, `Legal` e `Health`. Crie cada módulo quando sua fase começar. Separe controllers HTTP, serviços com regras de negócio e repositórios com SQL parametrizado. Use DTOs distintos para entrada, saída pública e saída administrativa. Documente a API com OpenAPI e os formatos de erro.
2. Use PostgreSQL no Neon. Use `DATABASE_URL` com pool para a aplicação e `DATABASE_URL_UNPOOLED` para migrations. Escolha um driver Node apropriado ao deploy e explique a decisão no README. Use Node LTS e lockfile. Mantenha a credencial exclusivamente no servidor. Forneça `.env.example` com valores fictícios.
3. Adote na primeira etapa somente o cadastro e os horários de confissão da migração `002_parishes.sql`, e os Links e totais diários de cliques da `003_parish_links.sql`. O portal já possui `001_parish_themes.sql` aplicado em produção. A API nova pode usar a mesma instância Postgres, mas o tema continua atendido pela função do frontend. Declare essa divisão de responsabilidade e uma única fonte para evoluir cada migração daqui em diante. Se adaptar SQL, registre o motivo e preserve o comportamento existente.
4. O novo projeto deve oferecer um comando de migração explícito, com histórico das versões, rodável em um banco vazio de teste. Valide em PostgreSQL antes de apontar para Neon. Para testes, crie duas paróquias e dados sintéticos por comando explícito de seed. Prepare um procedimento separado para cadastrar paróquias reais e conferir seus slugs antes de trocar as rotas do site. As migrações de produção não devem inserir automaticamente exemplos ou links de demonstração. Qualquer alteração externa em produção fica para uma etapa autorizada depois dos testes.
5. Entregue um health check para o processo e outro para a conexão com o banco, com falhas sanitizadas. Escolha a hospedagem da API independentemente do frontend. O NestJS pode ser avaliado em um projeto próprio na Vercel ou no runtime Node escolhido. Documente a configuração que de fato validar.

### Estrutura de diretórios

```text
paroquial-api/
  src/
    main.ts, app.module.ts
    config/                 # ambiente validado no startup
    database/               # conexão, transações e ciclo de vida do pool
    common/                 # filtro de erros, validação HTTP e IDs de requisição
    modules/
      auth/, health/, parishes/, links/, churches/, highlights/
      events/, liturgy/, themes/, memberships/, subscription-requests/
      onboarding/, billing/, legal/
  db/migrations/            # arquivos SQL versionados
  db/seeds/                 # dados sintéticos, executados sob demanda
  scripts/                  # migração, seed e cadastro controlado de paróquias
  test/                     # testes HTTP e integração com PostgreSQL
  .env.example, README.md
```

Cada módulo tem apenas os componentes de que precisa. Permissões compartilhadas ficam no `Auth`, enquanto regras específicas, como visibilidade de links, ficam no módulo responsável. Use `requestId` nos logs, com status e duração. Exclua cookies, tokens, credenciais, dados de contato e corpos de pagamento dos logs. Separe as variáveis de banco, porta, origem do frontend e provedores opcionais no `.env.example` e valide requisitos por ambiente.

## Contrato HTTP da primeira entrega

Use `/api/v1` como prefixo. Preserve objetos e listas simples, sem envelope. Responda com `201` em criações e `204` sem corpo nas deleções e no registro de clique. Use `401` sem sessão válida, `403` para administrador sem acesso à paróquia, `404` para paróquia ou registro inexistente, `422` para erros de campo e `503` para dependências temporariamente indisponíveis. Use o formato `{ "code": "...", "message": "...", "fields": { "campo": ["mensagem"] } }`, com `fields` opcional. Respeite códigos observados, como `TENANT_NOT_FOUND` e `LINK_NOT_FOUND`. A checagem de acesso da rota administrativa precede a exposição da existência de registros de outra paróquia.

| Método | Caminho | Comportamento |
| --- | --- | --- |
| `GET` | `/api/v1/tenants/:tenantSlug` | Cadastro público da paróquia e configurações da página |
| `PUT` | `/api/v1/admin/tenants/:tenantSlug` | Atualiza cadastro existente. Perfil e alterações na lista de confissões são gravados na mesma transação |
| `GET` | `/api/v1/tenants/:tenantSlug/links` | Lista apenas canais visíveis, em ordem estável |
| `GET` | `/api/v1/admin/tenants/:tenantSlug/links` | Lista canais visíveis e ocultos |
| `POST` | `/api/v1/admin/tenants/:tenantSlug/links` | Cria canal e devolve o registro |
| `PUT` | `/api/v1/admin/tenants/:tenantSlug/links/:linkId` | Edita o canal, inclusive visibilidade e posição, e devolve o registro |
| `DELETE` | `/api/v1/admin/tenants/:tenantSlug/links/:linkId` | Remove o canal da paróquia autorizada |
| `POST` | `/api/v1/tenants/:tenantSlug/links/:linkId/click` | Registra total diário apenas para canal público da paróquia, com incremento atômico |

### Campos públicos e persistência

- **Paróquia:** `id`, `slug`, `name`, `contato`, `telefone`, `endereco`, `cidade`, `estado`, `homeHeader`, `homeActions`, `confessionSchedule`, `linksPage`. Preserve campos opcionais e valores nulos de acordo com os tipos atuais. O corpo de atualização não altera `id` ou `slug`. O frontend hoje faz `GET` e depois envia o perfil combinado por `PUT`. Defina uma regra explícita para campos opcionais e não apague dados omitidos por telas que precisem migrar depois.
- **Capa:** `homeHeader` admite `imageUrl`, `imageOpacity`, `gradientFrom` e `gradientTo`. **Atalhos:** `homeActions` aceita `confissoes` e `secretaria`, cada um com `label`, `subtitle` e `href`. **Confissões:** lista ordenada de `{ dayLabel, startTime, endTime }`, com horas locais `HH:mm` e fim posterior ao início. Uma lista vazia pode remover todos os horários de forma explícita.
- **Canal:** `id`, `title`, `url`, `description`, `iconKey`, `colorKey`, `color`, `variant`, `featured`, `imageUrl`, `order`, `isActive`. O corpo da criação ou edição exclui `id`. Mapeie para as colunas SQL, por exemplo `icon_key`, `color_key`, `sort_order`, `is_active`. Resolva `tenantSlug` em `parishes.id` e sempre inclua o identificador da paróquia nas consultas de canais, inclusive quando o ID já for conhecido.
- Preserve os seis modelos `default`, `square`, `outline`, `soft`, `filled`, `pill`. Aceite URL de site com ou sem esquema explícito, `mailto:` e `tel:` conforme o frontend, validando sintaxe e bloqueando esquemas arbitrários. Preserve cor personalizada hexadecimal e formatos de ícone e cor já suportados. Use `isActive = true` quando não for informado na criação. Ordene por `sort_order` e depois `id`. A posição aceita zero e valores repetidos durante edição.
- **Modelos da página de links:** a paróquia ganha `linksPage` (objeto opcional, `null` ou ausente em paróquias antigas), lido em `GET /tenants/:tenantSlug` e gravado pelo mesmo `PUT /admin/tenants/:tenantSlug`, sem rota nova. Formato: `{ version: 1, template, header: { avatarUrl, coverUrl, title, description, showLocation }, linkStyle: { appearance, background, text, icon, radius, showIcons, showDescriptions, showDomains, align, overrideLinks }, shortcuts: { enabled, agenda, churches, portal } }`, todos os campos opcionais. Valores aceitos: `template` em `classic`, `institutional`, `minimal`, `compact`, `featured`, `mosaic`; `appearance` em `default`, `filled`, `outline`, `minimal`; `radius` em `none`, `sm`, `md`, `lg`, `full`; `align` em `start`, `center`; cores `#rrggbb`; imagens somente `http(s)`; `title` até 80 e `description` até 160 caracteres. Rejeite com 422 modelo desconhecido, cor, URL ou formato inválidos (a regra de referência é `linksPageError` em `src/shared/api/linksPage.ts`). Guarde em `parishes.links_page` (migração `009`) e mantenha o isolamento por `tenantSlug`. **Compatibilidade:** `null` ou ausente significa "manter o modelo Institucional"; paróquias criadas depois devem receber `{ "version": 1, "template": "classic" }`. Um `PUT` que omita `linksPage` não pode apagá-lo. Trocar de modelo só reescreve esse objeto, nunca apaga canais.
- **Campos dos canais para os modelos:** `description` (até 120 caracteres), `featured` (booleano, padrão `false`) e `imageUrl` (URL `http(s)` opcional, usada pelo card destacado). Mapeiam para `description`, `is_featured` e `image_url` de `parish_links`. Preserve-os em `GET`, `POST` e `PUT` dos canais; não alteram a ordenação nem `variant`, que continua valendo como modelo individual do botão.
- O React hoje reordena com vários `PUT`. Mantenha esses endpoints. Para ordenação atômica, ofereça também uma **extensão** `PUT /api/v1/admin/tenants/:tenantSlug/links/order` com `{ "ids": ["..."] }`. Valide sem duplicatas e exija o conjunto completo dos IDs atuais daquela paróquia antes de atualizar, dentro de uma transação. Teste que falhas não deixam uma ordem parcial. Registre que o cliente precisa passar a usar a nova rota para obter essa garantia.
- O evento de clique atual pode enviar `{ visitorId, referer }`. Não armazene esses valores. Registre somente o total por canal e dia no fuso da paróquia. Limite tráfego abusivo no endpoint e não exponha os totais sem uma necessidade definida.

## Sessão e integração entre os repositórios

- Durante esta entrega, preserve o login e o tema existentes. O frontend usa `GET`, `POST` e `DELETE` em `/api/launch-session`; a sessão devolve `user` e `adminTenants`, com `id`, `slug`, `name` e `role` para cada acesso. O tema usa `GET` e `PUT` em `/api/parish-theme?tenant=...`. Essas duas famílias de rota permanecem no deploy do frontend nesta etapa.
- Encaminhe apenas as rotas migradas `/api/v1` para o NestJS, preferencialmente por proxy no domínio do frontend. O cookie atual é `__Host-paroquial-session`, host-only, `HttpOnly` e `SameSite=Strict`. Uma chamada direta do navegador a outro domínio não recebe automaticamente esse cookie. Valide o encaminhamento de cookies e as requisições de escrita no ambiente de preview antes de mudar produção.
- Proposta para a transição: um guard no Nest consulta a sessão pelo endpoint já existente, em chamada servidor a servidor para uma origem fixa configurada em `FRONTEND_SESSION_ORIGIN`. Encaminhe apenas o cookie necessário, valide a resposta, imponha timeout e nunca aceite `user`, `role` ou `tenantSlug` de headers fornecidos pelo cliente como prova de permissão. Preserve a proteção de origem nas escritas e negue acesso se a origem, a sessão ou o vínculo forem inválidos. Não replique a senha do administrador no novo projeto.
- O `launchMode` atual mantém chamadas no mesmo domínio. `VITE_API_URL` só é usado fora desse modo. Além do proxy, será necessário retirar o MSW das rotas migradas em produção, caso contrário o navegador pode continuar interceptando as chamadas. Faça mudanças do frontend em uma entrega separada, mantendo os mocks úteis para testes e para áreas ainda não migradas. Se a API real falhar, mostre o erro em vez de voltar silenciosamente a dados de demonstração.

## Contratos das outras áreas ativas

As rotas abaixo correspondem ao frontend atual, salvo as que estão marcadas como propostas ou extensões. Defina o contrato completo na documentação desde o início e habilite as rotas conforme cada fase for validada. Para `POST` e `PUT` de recursos, retorne o registro no formato da leitura, a menos que o contrato indique `204`.

| Método | Caminho | Contrato |
| --- | --- | --- |
| `GET` | `/api/v1/tenants/:tenantSlug/churches` | Lista as igrejas, ordenadas por nome. Preserve `CHURCHES_PREMIUM_REQUIRED` quando a regra de plano se aplicar. |
| `POST` | `/api/v1/admin/tenants/:tenantSlug/churches` | Cria igreja, capela ou comunidade. |
| `PUT` | `/api/v1/admin/tenants/:tenantSlug/churches/:churchId` | Atualiza igreja da paróquia. Preserve `CHURCH_NOT_FOUND`. |
| `DELETE` | `/api/v1/admin/tenants/:tenantSlug/churches/:churchId` | Remove igreja e devolve `204`. |
| `GET` | `/api/v1/tenants/:tenantSlug/banners` | Lista os destaques por `order`, com desempate pelo ID. |
| `POST` | `/api/v1/admin/tenants/:tenantSlug/banners` | Cria destaque. |
| `PUT` | `/api/v1/admin/tenants/:tenantSlug/banners/:bannerId` | Atualiza conteúdo, aparência ou posição. |
| `DELETE` | `/api/v1/admin/tenants/:tenantSlug/banners/:bannerId` | Remove destaque e devolve `204`. |
| `GET` | `/api/v1/tenants/:tenantSlug/events?start=...&end=...` | Devolve as ocorrências públicas no intervalo. |
| `GET` | `/api/v1/admin/tenants/:tenantSlug/events?start=...&end=...` | Devolve ocorrências no intervalo para a administração. |
| `POST` | `/api/v1/admin/tenants/:tenantSlug/events` | Cria evento único ou série e devolve o evento base. |
| `PUT` | `/api/v1/admin/tenants/:tenantSlug/events/:eventId` | Edita pelo ID do evento base. Preserve `EVENT_NOT_FOUND`. |
| `DELETE` | `/api/v1/admin/tenants/:tenantSlug/events/:eventId` | Remove o evento base e suas ocorrências derivadas. Devolve `204`. |
| `GET` | `/api/v1/liturgy/today` | Devolve `{ referencia?, cor?, liturgia? }`, com valores opcionais ou nulos. Define a data no fuso do produto até o contrato aceitar paróquia. |
| `GET` | `/api/parish-theme?tenant=...` | Contrato em produção, atendido pelo frontend até a migração do tema. Devolve `{ storage: "shared" \| "browser", theme: { primary, accent, canvas } \| null }`. |
| `PUT` | `/api/parish-theme?tenant=...` | Contrato em produção, atendido pelo frontend. Recebe `{ primary, accent, canvas }`, valida cor e contraste e exige acesso administrativo à paróquia. |
| `GET` | `/api/v1/health/live` | **Proposta.** Confirma que o processo HTTP responde. |
| `GET` | `/api/v1/health/ready` | **Proposta.** Confirma que as dependências obrigatórias estão prontas. Falha com `503` sem expor detalhes da conexão. |

### Estruturas de conteúdo

- **Igreja:** `id`, `tenantId`, `nome`, `endereco`, `latitude`, `longitude`, `urlImg`, `telefone`, `tipo`. O corpo de escrita exclui `id` e `tenantId`. O banco admite um par de coordenadas nulas. Adapte para a convenção atual do frontend de coordenadas numéricas, como `0,0` para localização indisponível. Trate `(0,0)` na entrada como ausente e rejeite apenas uma coordenada ou valores fora dos limites. Preserve `matriz`, `capela` e os demais tipos já utilizados.
- **Destaque:** `id`, `tipo?`, `titulo`, `mensagem?`, `link?`, `bgImg?`, `bgColor?`, `order?`. Campos opcionais podem ser nulos conforme o contrato. O corpo de escrita exclui `id`. Valide tipos, URLs e os formatos de cor ou gradiente aceitos pela aplicação. Considere uma extensão `PUT /api/v1/admin/tenants/:tenantSlug/banners/order` com o mesmo contrato atômico de Links. Considere essa rota nova, porque o cliente atual atualiza cada item com `PUT`.
- **Evento:** `id`, `sourceId`, `occurrenceId`, `tenantSlug`, `title`, `description?`, `location?`, `start`, `end?`, `type`, `repeat`, `repeatUntil?`, `repeatWeekdays`, `repeatMonthDay?`. O corpo de escrita aceita `title`, `start` e os campos editáveis, sem IDs nem `tenantSlug`. Tipos: `missa`, `novena`, `reuniao`, `encontro`, `adoracao`, `movimento`, `outro`. Recorrência: `none`, `weekly`, `monthly`. A API recebe e devolve datas e horas locais da paróquia, sem deslocamento UTC no formato usado pelo frontend. Use `America/Sao_Paulo` como padrão e o fuso cadastrado quando disponível. Restrinja intervalos de consulta, valide fim posterior ao início e teste eventos que cruzem a meia-noite. Derive IDs estáveis das ocorrências e use `sourceId` para editar ou excluir a série. Confirme no cliente as regras de limite de datas e de recorrência mensal antes de mudar o comportamento.
- **Liturgia:** data, referência, cor, celebração e fonte. Defina uma origem antes de carregar conteúdo real. A geocodificação continua sendo consumida pelo frontend e não exige tabela nem endpoint próprio no escopo atual.

## Autenticação, permissões e contratação

O login em produção continua usando `/api/launch-session`. A tabela a seguir inventaria também os contratos usados na demonstração ou previstos pelo frontend. Implementar autenticação independente, e-mail e cobrança exige confirmar o provedor e validar os fluxos em teste antes de expor cada rota em produção. Os endpoints `__demo` pertencem apenas aos testes e mocks.

| Método | Caminho | Entrada e saída |
| --- | --- | --- |
| `GET` | `/api/launch-session` | Sessão atual em produção. Retorna `{ user, adminTenants, onboardingRequired? }`. |
| `POST` | `/api/launch-session` | Login atual com `{ email, password }`. Retorna sessão e define o cookie. |
| `DELETE` | `/api/launch-session` | Logout atual. Expira o cookie e retorna `204`. |
| `GET` | `/api/v1/auth/me` | Contrato alternativo de consulta à sessão. |
| `POST` | `/api/v1/auth/login` | Contrato alternativo de login com `{ email, password }`. |
| `POST` | `/api/v1/auth/logout` | Saída do fluxo alternativo. Retorna `204`. |
| `POST` | `/api/v1/auth/password/forgot` | `{ email }`. Resposta genérica `204` para pedidos válidos, sem revelar se a conta existe. |
| `POST` | `/api/v1/auth/password/reset` | `{ token, password }`. Retorna `204` após validar token expirável e de uso único via provedor. |
| `GET` | `/api/v1/onboarding` | Retorna os dados do cadastro autenticado e seu estágio. |
| `POST` | `/api/v1/onboarding/register` | `{ name, email, password, planId, termsVersion, acceptedTerms: true }`. Cria o cadastro e retorna estado `201`. |
| `POST` | `/api/v1/onboarding/start` | `{ planId }`. Inicia ou retoma a contratação a partir de uma conta existente. |
| `PATCH` | `/api/v1/onboarding` | Aceita `{ planId?, parish? }`. Atualiza o rascunho e a cotação, retornando o estado atual. |
| `POST` | `/api/v1/onboarding/verify-email` | `{ code }`. Valida o código e retorna o estado atualizado. |
| `POST` | `/api/v1/onboarding/resend-email` | Solicita reenvio com limite de frequência e retorna `204`. |
| `PATCH` | `/api/v1/onboarding/email` | `{ email }`. Atualiza o endereço e reinicia a verificação. |
| `GET` | `/api/v1/legal/:kind` | `kind` é `terms` ou `privacy`. Devolve `{ title, version, content }`. |
| `POST` | `/api/v1/onboarding/checkout` | `{ quoteVersion }`. Valida a cotação e devolve `{ url }` do checkout autorizado. Criação de sessão de pagamento idempotente. |
| `GET` | `/api/v1/admin/tenants/:tenantSlug/subscription` | Devolve a assinatura e as permissões aplicáveis. |
| `POST` | `/api/v1/admin/tenants/:tenantSlug/subscription/portal` | Devolve `{ url }` do portal de pagamento para gestor autorizado. |

### Estruturas de identidade e contratação

- **Sessão:** `user: { id, name, email }`, `adminTenants: [{ id, slug, name, role }]` e `onboardingRequired?`. Papéis existentes na proposta de banco: `owner` e `admin`. A revogação de acesso deve valer nas operações administrativas. Enquanto o login atual estiver ativo, o guard usa a sessão validada da Vercel como autoridade.
- **Onboarding:** `{ status, user, registration, tenantSlug?, demo? }`. `user` é nulo ou `{ name, email, emailVerified }`. `registration` é nulo ou `{ id, planId, parish, price }`. `parish` é nulo ou `{ name, city, state, slug }`. Estados: `account`, `verify_email`, `parish`, `review`, `payment_pending`, `payment_failed`, `checkout_expired`, `provisioning`, `active`.
- **Preço:** `{ amount, currency: "BRL", interval: "month", version }`. `amount` é um inteiro em centavos. Planos atuais: `basic`, `premium`, `pro`. O valor de uma contratação deve vir de uma cotação do servidor e ficar registrado com a versão aplicável.
- **Assinatura:** `{ planId, price, status, currentPeriodEnd, cancelAtPeriodEnd, canManage, demo? }`. Estados: `active`, `past_due`, `canceled`. `currentPeriodEnd` é um instante ISO com fuso. `canManage` é calculado a partir das permissões, sem confiar no cliente.
- **Solicitação via WhatsApp:** plano, responsável, e-mail, telefone, nome da paróquia, cidade, UF e slug desejado. Quando o acompanhamento for implementado, aceite registros apenas de um operador autorizado ou de uma integração verificada. Abrir o WhatsApp não comprova recebimento. Separe o acesso do operador às solicitações do acesso administrativo por paróquia.
- **Pagamento:** a página de confirmação consulta o estado da contratação. O backend deve confirmar pagamentos com o provedor e processar eventos idempotentemente. Redirecionamentos e parâmetros do navegador não confirmam pagamento.

### Extensões propostas, sem chamadas no frontend atual

| Método | Caminho | Entrada e autorização |
| --- | --- | --- |
| `GET` | `/api/v1/admin/tenants/:tenantSlug/members` | Lista membros daquela paróquia. Restrito ao proprietário. |
| `POST` | `/api/v1/admin/tenants/:tenantSlug/members` | `{ userId, role }` para vincular uma conta já identificada. Restrito ao proprietário. |
| `PATCH` | `/api/v1/admin/tenants/:tenantSlug/members/:userId` | `{ role }` para mudar o papel. Restrito ao proprietário. |
| `DELETE` | `/api/v1/admin/tenants/:tenantSlug/members/:userId` | Revoga o acesso, retorna `204`. Proteja a remoção ou rebaixamento do último proprietário na mesma transação. |
| `GET` | `/api/v1/ops/subscription-requests` | Lista paginada com filtro de estado. Restrito a operadores da plataforma por uma autorização própria, separada de `adminTenants`. |
| `POST` | `/api/v1/ops/subscription-requests` | Registra uma solicitação recebida. Exige os dados de contato, plano, paróquia e slug desejado. Restrito aos operadores. |
| `PATCH` | `/api/v1/ops/subscription-requests/:requestId` | `{ status, parishId? }`. Atualiza o acompanhamento, com registro de quem operou. Restrito aos operadores. |
| `POST` | `/api/v1/billing/webhooks/:provider` | Recebe eventos no formato do provedor escolhido. Valida assinatura sobre o corpo esperado pelo provedor, evita reprocessamento e grava transições financeiras em transação. |

Revise essas extensões com o fluxo de operação antes de implementar. Se for preciso auditar alterações de solicitações ou deduplicar webhooks, proponha migrações próprias. As tabelas atuais ainda não incluem trilha de auditoria nem caixa de entrada de webhooks. Credenciais, códigos de e-mail, sessões e dados de cartão ficam fora das tabelas do Paroquial.

## Esquema e fases de implementação

| Fase | Migração e tabelas | Responsabilidade |
| --- | --- | --- |
| Existente | `001` → `parish_themes` | Já aplicada. Tema por slug, com cores principal, de destaque e de fundo. Preservar registros publicados. |
| 1 | `002` → `parishes`, `parish_confession_schedules` | Cadastro, contato, localização, fuso, capa, atalhos e horários ordenados. |
| 1 | `003` → `parish_links`, `parish_link_daily_clicks` | Links por paróquia, aparência, posição, visibilidade e contagem agregada diária. |
| 2 | `004` → `parish_churches`, `parish_highlights` | Locais com coordenadas opcionais e destaques com mídia e posição. |
| 3 | `005` → `parish_events`, `liturgy_days` | Eventos base com recorrência e liturgia por data. Ocorrências são derivadas no servidor. |
| 4 | `006` → `paroquial_users`, `parish_memberships` | Identidade externa e associação entre usuário, paróquia e papel. Senhas e sessões ficam com o serviço de autenticação. |
| 5 | `007` → `subscription_requests` | Solicitações recebidas e estados de atendimento. Acesso restrito a operadores autorizados. |
| 6 | `008` → `legal_documents`, `onboarding_registrations`, `parish_subscriptions` | Documentos versionados, aceite, cotação, estágio do cadastro e assinatura. Depende do provedor de identidade e das decisões de cobrança. |

Use as chaves e restrições dos SQLs de referência. As tabelas de conteúdo pertencem à paróquia pelo UUID e o slug identifica a paróquia nas rotas. O tema legado continua vinculado pelo slug até existir uma migração de dados aprovada. Use datas de auditoria em `timestamptz` e atualize `updated_at` nas escritas. Para operações que afetam múltiplas linhas, como perfil e horários ou reordenação, use transação. O cadastro de paróquias reais nesta etapa é feito por procedimento controlado de provisionamento, sem adicionar CRUD global público.

## Validação e entrega esperadas

- Entregue um repositório executável com `dev`, `build`, `lint`, `test`, testes de integração e comando de migração. Inclua README, `.env.example`, SQLs aprovados para o ambiente de teste, OpenAPI e instruções para executar localmente sem usar credenciais do frontend.
- Teste a integração com PostgreSQL. Cubra sessão ausente, administrador autorizado, acesso cruzado entre duas paróquias, campos inválidos, criação, edição, exclusão, publicação e ocultação, ordenação atômica e preservação de dados após nova leitura. Confirme que a leitura pública nunca retorna um link oculto.
- Prove o fluxo com uma paróquia de teste. Crie um canal como administrador, confirme que aparece depois de uma nova requisição anônima, oculte-o e confirme que some da lista pública e permanece na lista do administrador. Documente como validar o mesmo fluxo com o React no preview.
- Nas fases seguintes, valide os contratos das telas contra a API real, incluindo igreja sem coordenadas, atualização de capa e confissões, destaque reordenado e série de eventos em mais de um fuso. Para identidade e cobrança, verifique revogação de acesso, confirmação de e-mail, pagamento idempotente e proteção de dados privados antes de habilitar as integrações.
- Se houver credenciais e autorização disponíveis para criar o repositório remoto, use o nome `paroquial-api`. Se não houver, deixe o repositório local pronto e informe o que falta. Não use URLs ou credenciais reais nos testes, no Git ou no exemplo de ambiente.
- Ao concluir, mostre a estrutura criada, as rotas implementadas, os comandos de teste e seus resultados. Identifique o que resta para integrar o frontend e para publicar a API. Não considere deploy ou integração concluídos sem verificá-los.
