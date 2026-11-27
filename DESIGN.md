---
name: Paroquial
description: Interface paroquial acolhedora e contemporânea
colors:
  canvas: "#f7f7ef"
  surface: "#fffef9"
  ink: "#163b31"
  muted: "#53685f"
  line: "#dbe3d9"
  control-border: "#7d9185"
  primary: "#17654d"
  primary-hover: "#104b39"
  selection: "#e4eddd"
  focus: "#17654d"
  accent: "#f1ca67"
  accent-ink: "#514019"
  success: "#216142"
  warning: "#865915"
  danger: "#b33038"
  map-background: "#f6f5f0"
  landing-tint: "#dce9d4"
  landing-sky: "#a9c797"
typography:
  pricing:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: 1.25
  pricing-desktop:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 600
    lineHeight: 1.25
  display:
    fontFamily: "Fraunces, Georgia, serif"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "24px"
    fontWeight: 500
    lineHeight: "32px"
  body:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  label:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: "20px"
rounded:
  control: "8px"
  card: "12px"
  surface: "16px"
spacing:
  tight: "8px"
  control: "12px"
  group: "16px"
  section: "24px"
  spacious: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.card}"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-solar:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.card}"
    height: "44px"
  input:
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "48px"
  surface:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "16px"
  tab-selected:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    height: "44px"
  calendar-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.card}"
---

# Design System: Paroquial

## Overview

**Creative North Star: "Acolhedor e contemporâneo"**

A identidade aprovada combina verde profundo, creme, detalhes solares e fotografia real. Fraunces dá presença aos títulos; Manrope mantém tarefas e programação legíveis. Superfícies claras e painéis verdes estabelecem hierarquia sem esconder a informação.

Marketing e produto compartilham a paleta, mas têm composições diferentes. A apresentação comercial usa seções amplas, demonstrações e conteúdo de contratação. As áreas pública e administrativa priorizam consulta, edição e contexto da paróquia. Não transportar a estrutura promocional para formulários ou agenda.

**Key Characteristics:**
- Fotografia configurada pela paróquia e alternativas existentes.
- Títulos editoriais e controles diretos.
- Navegação pública inferior com quatro destinos. Administração usa menu lateral fixo no desktop e navegação inferior no mobile; subáreas permanecem em abas.

## Colors

O bloco de tema de `src/shared/styles/index.css` é a fonte normativa. `src/shared/styles/admin.css` mantém aliases administrativos para os mesmos tokens.

- **Primary:** verde das ações, seleção administrativa e foco; primary-hover aprofunda o verde no hover.
- **Secondary:** accent é o solar das ações destacadas, datas selecionadas e indicadores móveis; accent-ink acompanha esses fundos.
- **Neutral:** canvas é o creme de fundo; surface, o creme claro das superfícies; ink, o verde profundo de texto e painéis invertidos; muted, o texto auxiliar. Line separa conteúdo; control-border delimita campos com mais contraste.
- **Feedback:** success, warning e danger indicam estado junto de texto ou ícone. Alguns componentes existentes usam utilitários de verde, âmbar e vermelho.
- **Contexto:** map-background pertence à cartografia; landing-tint e landing-sky apoiam a apresentação comercial.

Canais oficiais conservam cores próprias e seis templates: Arredondado, Quadrado, Contorno, Suave, Preenchido e Pílula. `linkPresentation.ts` resolve cores e contraste do template preenchido; essas escolhas não são tokens institucionais.

## Typography

Fraunces e Manrope são fontes variáveis locais em `public/fonts/`, com font-display swap. Fraunces usa pesos de 400 a 700; Manrope, de 400 a 800.

- **Display:** home pública de 36px a 54px; páginas administrativas de 32px a 44px. Peso 500 e entrelinha compacta.
- **Title:** títulos de superfície e seções administrativas em 24/32px.
- **Body:** Manrope em 16/24px para conteúdo, entradas e atividades.
- **Label:** 14/20px e peso 600 nos rótulos; 13px permanece em metadados e navegação. Horários e contagens usam numerais tabulares.

## Layout

Páginas públicas principais usam containers de até 1152px; Links, até 768px. A administração usa até 1264px, dashboard de até 1200px e formulários padrão de até 768px. Marketing chega a 1280px. As larguras respondem à tarefa.

Margens variam de 16–20px no celular a 24–40px no desktop; grupos usam 8–16px e seções, 24–32px. Breakpoints existentes: sm 640px, md 768px, lg 1024px e xl 1280px. A home empilha identidade e fotografia no celular e as coloca lado a lado a partir de md.

No administrativo, a partir de 1024px o menu lateral permanece fixo e sempre visível. Sua largura é 256px, passando a 272px em telas a partir de 1280px. O conteúdo e a barra de salvar reservam essa largura. Painel e agenda adaptam suas colunas pela largura disponível do conteúdo, usando o container nomeado admin. Abaixo de 1024px, preservar a navegação inferior e reservar 72px mais safe-area. A barra de salvar fica no rodapé no desktop e acima da navegação no mobile. Abas administrativas rolam horizontalmente. Igrejas preserva mapa, busca e painel de lista/detalhes, com compensação da altura do carrossel.

## Elevation & Depth

A estrutura padrão usa bordas de 1px e contraste tonal. Diálogos, menus e controles de mapa usam sombras para indicar sobreposição. O backdrop escurece o conteúdo atrás de diálogos. Não aplicar sombras a toda superfície.

## Shapes

Campos e abas têm cantos de 8px; controles e itens, 12px; superfícies maiores e fotografia, 16px. Pílulas aparecem em indicadores e templates configuráveis de links. Lucide é a família de ícones; ícones decorativos ficam ocultos da árvore de acessibilidade.

## Components

- **Plans:** `PlanPricing` organiza os planos do catálogo `offer.ts`, com limites em uma área própria e `PlanBenefits` compartilhado entre apresentação, cadastro e assinatura. Recursos em definição ficam fora da lista de incluídos. O Pro herda apenas os recursos confirmados do Premium. O catálogo de preços, identificadores e funcionalidades permanece a fonte de verdade. Comparação em três colunas a partir de 1024px; abaixo disso, planos empilhados. Preços usam Manrope 40/44px.

- **Buttons:** primários verdes com texto branco e altura mínima de 44px; a ação principal do resumo administrativo é solar. Hover aprofunda a cor ou muda o fundo. Disabled reduz opacidade, conserva rótulo e impede ação. Loading preserva texto e indicador de atividade.
- **Surfaces:** `AdminSurface` usa surface, borda line, raio 16px e padding de 16px, ampliado a 24px a partir de sm. Cabeçalhos compartilhados estabelecem a hierarquia editorial.
- **Fields:** `AdminFormStyles` define altura mínima de 48px, canvas a 60%, borda control-border, raio 8px e padding horizontal de 14px. Foco muda fundo para surface e borda para primary, com anel discreto. Erro usa danger e mensagem associada; disabled conserva legibilidade.
- **Navigation:** `BottomNavigation` combina ícone e texto. No celular o ícone ativo tem indicador solar de 64 × 32px com cor accent-ink e rótulo em negrito na cor ink; cada destino mantém área de toque mínima de 56px de altura. A partir de md o item ativo fica verde com texto branco. `AdminSectionTabs` integra o cabeçalho mobile, marca a subárea ativa com texto e sublinhado em primary e a mantém visível na rolagem.
- **Admin page headers:** `AdminPageHeader` usa superfície e borda inferior para delimitar o contexto da página. Título e descrição ficam agrupados; a ação principal tem preenchimento e a secundária usa texto discreto. O acesso genérico ao site público permanece na sidebar desktop e no cabeçalho mobile. Links para a página pública específica usam ícone no mobile e o rótulo curto “Ver no site” em telas amplas, preservando o nome acessível contextual.
- **Events:** `EventRowContent` compartilha horário, atividade, local e estado. Horário em andamento/próximo recebe verde e branco; encerrados mantêm contraste e rótulo explícito. Itens conservam semântica de link ou botão conforme a tarefa.
- **Calendar:** data escolhida solar, hoje sublinhado e eventos indicados por ponto com descrição acessível. Preservar setas, Home/End, preferência semana/mês e rótulos completos das datas.
- **States and dialogs:** preservar skeleton, loading anunciado, erro com recuperação e vazio informativo. Formulários mantêm confirmação de descarte, bloqueio durante envio, foco contido, Escape e restauração de foco. SaveBar fica acima da navegação e reserva espaço no formulário.
- **Photography and motion:** `CoverImage` mantém recorte cover, imagem configurada, alternativa e fallback sólido. Revelação da capa: 650ms, cubic-bezier(0.16, 1, 0.3, 1), sem esconder conteúdo. Marketing usa entradas de 650ms e telas de 900ms. Reduced motion interrompe animações e transições.

## Do's and Don'ts

### Do:
- Do reutilizar tokens semânticos e componentes existentes.
- Do manter foco visível, recuperação de erros e preferência por movimento reduzido.
- Do preservar fotografias, conteúdo e personalizações configuradas pela paróquia.

### Don't:
- Don’t recolher o menu lateral desktop nem substituir a navegação inferior mobile por ele.
- Don’t aplicar Fraunces a campos, horários ou navegação.
- Don’t substituir cores e formas configuráveis dos canais pelo tema institucional.

## Landing comercial: Secretaria à comunidade

A rota comercial apresenta um compromisso inteiro: da edição pela secretaria à consulta
no navegador dos fiéis. Comece pelo benefício concreto, depois mostre as tarefas do
produto, os planos mensais, as dúvidas de contratação e o contato. Evite repetir capturas
ou usar depoimentos e métricas sem evidência. As imagens da demonstração vêm do próprio
produto com dados de demonstração.

- **Tokens semânticos:** use pinho (ink) em títulos e ações secundárias, creme (canvas)
  como fundo principal, branco quente (surface) para a demonstração e controles,
  verde (primary) para a ação principal e dourado (accent + accent-ink) no horário
  destacado. Use muted em textos auxiliares, line em divisórias e control-border
  em campos que precisam de contorno. Herde o anel focus dos controles existentes.
- **Tipografia e grid:** Fraunces nos títulos, Manrope no texto e controles. Use peso
  médio para títulos, 16–18 px para texto e numerais tabulares em horários e preços.
  A abertura usa 39–74 px e os títulos de seção 36–48 px. Alinhe seções no contêiner
  de 1280 px, com 20 px de margem interna, ampliados para 40 px a partir de 768 px.
  Empilhe a abertura em telas pequenas, disponha as capturas lado a lado a partir
  de 640 px e coloque o texto ao lado da demonstração a partir de 1024 px.
- **Componentes:** botão primário verde com altura mínima de 48 px e raio de 8 px,
  ações secundárias em texto ou contorno, campos de mesma altura. Use divisórias em
  vez de envolver cada bloco em cartões. A comparação de preços se apoia num só
  conjunto de linhas e destaca o plano recomendado com cor de superfície.
- **Imagens e movimento:** use WebP com dimensões explícitas e ampliação acessível
  por teclado. Priorize a captura da secretaria, carregue as imagens fora da dobra
  sob demanda e preserve o foco ao fechar uma ampliação. Use uma entrada breve
  na abertura e transições de cor nos controles apenas com movimento permitido.
  Evite perspectiva, rolagem animada e efeitos contínuos.
- **Escopo:** estes padrões são exclusivos da landing comercial. As interfaces
  pública e administrativa continuam seguindo as demais regras deste documento.

## Feedback de operações no módulo Site

- Confirme operações concluídas em um toast curto com o resultado: “Canal criado”,
  “Destaque atualizado”, “Canal excluído” ou “Aparência publicada”. Use o AppToaster
  existente. Reserve toast de erro para eventos sem um formulário ou painel associado.
- Mantenha erros de gravação, exclusão e ordenação no contexto onde podem ser corrigidos.
  Preserve o rascunho, diga o que falhou e permita tentar novamente. Validação de
  campos fica junto do campo. Durante requisições, desabilite as ações envolvidas.
- Solicite confirmação antes de excluir ou descartar um rascunho. Na tela Aparência,
  mostre a barra de publicação no topo do editor em todos os estados. Deixe o botão
  desabilitado se o rascunho estiver limpo, inválido ou sendo publicado. A prévia
  acompanha o rascunho e a publicação continua sendo explícita.

## Landing comercial — revisão SaaS (novembro de 2026)

Esta revisão substitui a composição anterior da landing: abertura centralizada,
Manrope nos títulos (peso 800, tracking até -0.04em), demonstração maior em molduras
com desktop e celular, recursos em grade assimétrica e planos em cards separados.
Premium recebe borda verde, cabeçalho tonal e indicação Recomendado. A navegação
permanece no topo e a contratação encerra a página em um painel verde profundo.

O tema fica isolado em `src/features/marketing/landing.css`: canvas #f5f7f6,
surface #ffffff, ink #162c26, muted #576660, line #dce4df, control-border #82928a,
primary/focus #146349, primary-hover #0c4935, selection #e9f2ed,
accent #edcc83 e accent-ink #4e3c17. A apresentação usa ainda #e8f0eb e #edf5ef;
molduras #233d32, indicadores #acbdb3 e sombra rgb(17 48 36 / 30%).
O encerramento usa fundo #163d2d, texto branco, texto auxiliar #c8ddd1,
linha #426354 e ação solar com texto #342b18 e hover #f7dca5.

Cards conservam raio de 16px; a moldura de demonstração usa 24px e o telefone
24px (14px no celular). Textos das molduras ilustrativas usam 8–11px conforme
a escala do dispositivo; legenda 10–12px e faixa de recursos 11–13px. Conteúdo,
planos e controles continuam usando os tamanhos legíveis do produto. Capturas
reais continuam ampliáveis com teclado, fechamento por Escape e retorno do foco.
Todas essas decisões são exclusivas da landing; preservam os temas das paróquias.

## Cadastro de igrejas e capelas — fluxo simplificado

O cadastro usa duas etapas: Identificação (nome e tipo em opções visuais) e
Localização (busca confirmada pelo usuário, mapa e coordenadas avançadas).
Um stepper mostra a etapa atual. Voltar preserva nome, tipo, endereço e ponto;
a primeira etapa só avança com nome preenchido e a segunda só cadastra com
coordenadas válidas. Nome repetido gera orientação sem impedir locais homônimos.
Foto e telefone ficam na edição direta, após o cadastro. Foto ausente não é pendência.

O endereço exibido no site aparece após selecionar a localização, ou quando já
há endereço preenchido. O botão Buscar permanece explícito; resultados aceitam
setas e Escape. Confirmar o ponto no mapa retorna ao formulário, sem gravar o local
antes de Cadastrar igreja. Manter foco, preservação de rascunho, erro contextual,
confirmação de descarte e feedback de sucesso existentes.

## Card de igrejas na administração

A administração reutiliza ChurchCarousel com ação Editar igreja no lugar de
Ver detalhes. O marcador seleciona o card; editar é uma ação explícita. A lista
continua oferecendo edição direta. Setas, gesto horizontal e teclado alternam
entre os locais filtrados. No celular, reservar espaço para o FAB com rótulo
“+ Nova Igreja”; no desktop, o card fica à direita da lista. O enquadramento do
mapa considera a altura do card para manter a localização selecionada visível.

## Marcadores de igrejas

Matriz usa silhueta de duas torres, base de 50px (56px selecionada), verde primário
e cantos de 14px. Capela usa fachada simples e fundo surface; Comunidade usa
pessoas, fundo selection e forma circular. Ambas têm base de 40px (46px selecionada).
Todos conservam ponta no ponto geográfico, contorno branco e sombra suave.
A seleção usa accent/accent-ink, além de tamanho e ordem de sobreposição.
As telas pública e administrativa abrem com a Matriz selecionada quando houver;
links que escolhem outra igreja têm precedência. Visão geral continua disponível.

## Alteração do endereço da paróquia

Em Paróquia → Dados e contato → Endereço do site, o administrador pode revisar e
confirmar um novo identificador. Exigir perfil sem alterações pendentes, formato
válido, identificador não reservado e disponibilidade na gravação. A ação é separada
do formulário institucional. Em conflito ou falha, preservar a entrada e explicar
como corrigir. No sucesso, manter o tema e a identidade da sessão e navegar com
replace para o novo painel. Não usar a apresentação destrutiva de exclusão.
