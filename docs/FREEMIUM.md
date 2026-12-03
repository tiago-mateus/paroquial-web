# Fundação comercial e Gratuito

Para as migrações atuais, a recuperação de senha e a abertura controlada, use o [roteiro de prontidão](FREEMIUM_READINESS.md). As decisões deste documento registram a implementação inicial.

O frontend de lançamento já tinha uma oferta de interesse, um fluxo mensal alternativo e login administrativo legado. A API NestJS validava a sessão desse administrador em /api/launch-session e já aplicava o escopo da paróquia. Não havia armazenamento de contas verificadas na API, provisionamento self-service ou política comercial ativa. As tabelas de pagamentos propostas no repositório web permanecem independentes deste ciclo.

## Contrato e quotas

GET /api/v1/commercial/catalog oferece valores em centavos, ciclos, disponibilidade e limites. A landing habilitada usa os dados validados da API. Se a consulta falhar ou o cadastro estiver indisponível, apresenta a proposta estática e encaminha ao interesse. O Institucional mantém o contato separado. Preços pagos continuam como referências, sem vínculo financeiro.

| Recurso | Gratuito | Básico | Premium | Pro |
| --- | ---: | ---: | ---: | ---: |
| Mensal em centavos | 0 | 2790 | 4990 | 7990 |
| Anual em centavos | 0 | 27000 | 49000 | 79000 |
| Canais oficiais | 3 | 10 | 30 | Sem teto comercial |
| Ocorrências iniciadas no mês | 30 | 120 | 400 | Sem teto comercial |
| Igrejas e capelas | 1 Matriz | 10 | 30 | Sem teto comercial |
| Destaques simultâneos | 0 | 3 | 10 | 20 |
| Modelos de links | 2 | 4 | 6 | 6 |

O servidor só aplica quotas a paróquias com vínculo comercial explícito. Novos cadastros recebem apenas o Gratuito. Contam todos os canais cadastrados, inclusive ocultos. Cada celebração conta no mês de início no calendário local da paróquia. O cálculo usa o expansor de ocorrências existente, inclusive em alterações de datas. Excluir uma ocorrência avulsa ou série libera as posições correspondentes. A API atual não tem edição ou cancelamento isolados de ocorrências. Séries de planos com quota precisam terminar em até 366 dias, para que todos os meses afetados sejam verificáveis na escrita. A tabela existente de destaques não possui agendamento e cada registro fica ativo até a remoção. A quota reflete essa semântica. Se períodos de publicação forem adotados, a regra deverá verificar a sobreposição antes da ativação.

A criação ou edição usa o lock da paróquia já existente e a transação que grava o recurso. O plano Gratuito aceita os modelos Clássico e Minimalista. Os demais valores ficam no catálogo como proposta. O painel mostra uso, quotas, criação de Matriz, evento e canal, e permite publicar ou abrir a página pública.

## Identidade, provisionamento e publicação

A API oferece cadastro, login, envio e confirmação do código, consulta de slug, ativação e retomada. Novas contas reutilizam o cookie de sessão e o guard administrativo existentes. O token novo identifica uma sessão persistida e revogável, sem carregar permissões. O acesso de lançamento preexistente continua validado pela rota original. A nova conta grava aceite versionado, senha com scrypt e sessão por hash. O código aleatório expira em 30 minutos, tem cinco tentativas por envio e intervalo mínimo de um minuto. Há limites persistidos de cadastro, login, envio e consulta. As mutações exigem a origem exata do frontend.

A ativação trava a conta, reserva o slug sob o mesmo lock usado pelo renomeio, cria a paróquia em rascunho e grava o vínculo Gratuito e o administrador na mesma transação. As repetições devolvem a paróquia já vinculada. Consultas de disponibilidade são indicativas. Slugs reservados, atuais e históricos são bloqueados na operação definitiva. A confirmação de e-mail comprova o controle do endereço. A página não recebe selo de reconhecimento institucional. A publicação é explícita, e um visitante anônimo não lê conteúdo de rascunho. A personalização usa o armazenamento compartilhado de temas, mantendo o editor existente.

## Implantação e próximos passos

1. Aplicar a migração 013 do paroquial-api primeiro em ambiente controlado. A publicação preexistente é preservada pelo valor padrão. Tenants legados não recebem vínculo comercial.
2. Configurar na API o banco, FRONTEND_SESSION_ORIGIN, FREE_TERMS_URL e FREE_TERMS_VERSION. Os termos devem ser aprovados antes de abrir o cadastro. Usar FREE_MAIL_ENDPOINT com um relay existente e FREE_MAIL_TOKEN para seu bearer. O relay recebe POST JSON com to, subject e text. Configuração HTTP sem token só é aceita em loopback para testes. Nenhum serviço foi contratado.
3. Servir frontend e /api/v1 na mesma origem com HTTPS. No Vite local, usar PAROQUIAL_API_ORIGIN para o proxy. Em implantação, encaminhar os caminhos no proxy do ambiente sem alterar Origin. Manter o recurso apagado até que o roteamento da API, os tenants legados e a demonstração estejam integrados. Depois, compilar com VITE_FREEMIUM_ENABLED=true. A ausência de configuração comercial mantém o CTA manual.
4. Validar entrega de e-mail, políticas de retenção e rate limiting no proxy. Por padrão a API não confia em X-Forwarded-For e o limite por IP pode agrupar usuários atrás de um proxy. Configurar encaminhamento confiável no ambiente antes de abrir o cadastro. Planejar remoção periódica de sessões e buckets expirados. A redefinição de senha segue a configuração do roteiro de prontidão.
5. Definir contestação por uso indevido de identidade, política de duplicidade institucional e revisão operacional. O cadastro por e-mail e a publicação explícita limitam exposição inicial. Slug disponível é um endereço técnico, sem prova de legitimidade institucional.
6. Para pagamentos, conectar um catálogo versionado a cotações aceitas pelo servidor, validar transições e preservar conteúdo acima dos novos limites. Confirmar pagamento com webhook autenticado e idempotente antes de ativar plano pago. Nenhum checkout, assinatura financeira ou alteração de preço em produção foi executado.

A regressão de integração usa NestJS e PGlite pelo protocolo PostgreSQL, com e-mail capturado por um relay local. O ambiente descartável permite exercitar migrações, rollback, concorrência e isolamento. Ele não substitui a homologação em PostgreSQL do ambiente de implantação nem a validação de entrega de e-mail.

## Arquivos do ciclo

- API. Migração `013_commercial_core.sql`, configuração `src/config/config.ts`, módulos `auth` e `parishes`, repositórios de links e eventos, módulo de igrejas e repositório compartilhado de conteúdo. Testes em `test/freemium.integration.test.cjs` e `test/api.integration.test.cjs`.
- Web. Roteamento e inicialização em `src/app`, cliente HTTP e configuração de lançamento em `src/shared`, login em `src/features/auth`, catálogo e CTAs em `src/features/marketing`, formulários em `src/features/subscription`, painel e feedback de quotas em `src/features/admin` e tema em `src/shared/theme`. O proxy local fica em `vite.config.ts`. Os testes cobrem o contrato remoto do catálogo e a regressão de tema e formulário.
