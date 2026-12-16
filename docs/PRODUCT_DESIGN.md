# Design do produto

## Princípios e identidade

O público chega à página de links para encontrar horários, locais e canais oficiais. A secretaria usa o painel para manter esse conteúdo. A interface pública dá espaço à fotografia e à identidade da paróquia. O painel usa superfícies mais quietas, linhas legíveis e ações com verbos explícitos.

Fraunces aparece nas capas, nos títulos de seção e nos diálogos. Manrope é a fonte de interface, incluindo campos, horários, valores, mensagens e rótulos. A capa e os modelos de links podem mudar de composição conforme o conteúdo e a personalização. Ícones Lucide indicam ações ou ajudam a reconhecer destinos. Ícones ornamentais usam `aria-hidden`, e botões só com ícone precisam de um nome acessível.

## Tipografia, ritmo e superfície

| Uso | Implementação atual |
|---|---|
| Seções públicas | `SectionHeading` usa Fraunces 26 px, chegando a 30 px em `sm`. |
| Seções administrativas | `AdminSurfaceHeader` usa Fraunces 20 px e descrição de 14 px. |
| Títulos de formulário em diálogo | Fraunces 24 px, peso médio, cabeçalho com divisória. |
| Texto de interface | 16 px para texto principal e campos grandes. Rótulos, descrições e erros de formulário usam 14 px. Horários de listas podem usar numerais tabulares. |
| Espaçamento | A unidade Tailwind é 4 px. Os grupos mais usados são 8, 12 e 16 px. Áreas e seções alternam 16, 24 e 32 px conforme largura e densidade. |
| Superfícies | `canvas` é o fundo de página. `surface` organiza cartões e diálogos. `AdminSurface` oferece cartão e superfície sem contorno. Listas usam `line` como divisória. |
| Arredondamento e elevação | Controles compartilhados usam 12 px, botões de ícone usam 8 px e superfícies principais usam 16 px. Diálogos flutuantes e notificações usam sombra para indicar elevação. Templates de links podem definir seus próprios raios. |

## Tokens e personalização

O CSS em [index.css](../src/shared/styles/index.css) fornece os valores padrão. [palette.ts](../src/shared/theme/palette.ts) gera os valores dos temas a partir das cores principal, destaque e fundo. O produto oferece Verde paroquial, Azul profundo, Vinho litúrgico e Terracota, além de cores personalizadas.

| Tokens | Papel |
|---|---|
| `canvas`, `surface`, `ink`, `muted` | Fundo, superfície, texto principal e secundário. |
| `primary`, `primary-hover`, `focus` | Ações principais, links, interação e indicador de foco. |
| `selection`, `accent`, `accent-ink` | Estado selecionado e destaque com cor de leitura associada. |
| `line`, `control-border` | Divisórias suaves e limites de componentes interativos. Use a borda de controle quando a forma do campo indica que ele pode ser operado. |
| `success`, `warning`, `danger` | Estados funcionais definidos pelo produto. Combine cor, texto e, quando útil, um ícone. |

A página de links tem seis layouts em [templates](../src/features/links/templates). As decisões de template, cor, raio, modo de exibir ícones e densidade pertencem à composição pública. A aparência do portal e a aparência dos links têm editores distintos.

## Controles, formulários e estados

- [controls.ts](../src/shared/styles/controls.ts) define botões principais, secundários, discretos e destrutivos e campos de 40, 44 e 48 px. Use 44 px para ações comuns e 48 px para campos de formulário quando houver espaço. [IconButton](../src/shared/components/IconButton.tsx) usa alvo de 44 px e ícone padrão de 18 px.
- [AdminFormStyles](../src/features/admin/AdminFormStyles.ts) reúne estilo de campo, rótulo e erro administrativo. Campos inválidos indicam o estado e associam a mensagem ao campo. O editor de eventos mantém o aviso sobre edição e exclusão de séries junto às ações.
- [AdminFormDialog](../src/features/admin/AdminFormDialog.tsx) e o editor de eventos usam cabeçalho, corpo rolável e rodapé separado. Cancelar vem antes da ação principal. Nas confirmações destrutivas, o foco inicial vai para a opção segura. Ao fechar, devolva o foco ao acionador quando estiver disponível. Preserve o rascunho após falhas e mantenha a confirmação de descarte.
- [PageState](../src/shared/components/PageState.tsx) fornece estados vazios e de erro com título, descrição e ação opcional. Use a variante em linha quando a seção já fornece a superfície. Os esqueletos preservam a estrutura das listas quando há carregamento.
- [AdminSaveBar](../src/features/admin/AdminSaveBar.tsx) sinaliza alterações pendentes, salvamento, sucesso e falha. Erros com ação permanecem no contexto do formulário. Notificações breves confirmam ações concluídas em outras superfícies.

## Mural público

O mural usa uma coluna de leitura, título Fraunces e uma passagem breve em fundo `selection`. “Pedir oração” é a única ação primária da página. O filtro é um seletor nativo e mantém os mesmos critérios do mural. As intenções usam `surface` e `line`, com identificação neutra e tempo relativo; a ação “Rezar” fica separada do menu de moderação.

## Responsividade e acessibilidade

Em larguras pequenas, o painel usa navegação inferior e formulários de tela inteira. A barra lateral administrativa entra em 1024 px. A navegação pública tem quatro destinos fixos: Início, Agenda, Igrejas e Links. Quando o mural está ativo, os atalhos do Evangelho e das Intenções de oração ficam lado a lado. Abaixo de 640 px de espaço disponível, os cartões têm a mesma largura, com ícone acima do texto. O Evangelho usa a cor litúrgica no fundo, mostra a referência e mantém o nome da celebração na descrição acessível. Os comunicados vêm abaixo. O card de oração balança até 1° para cada lado por 450 ms assim que pelo menos metade do card fica visível e repete uma vez 10 segundos depois. O movimento respeita a visibilidade, o foco, o toque e a preferência por movimento reduzido. A barra reserva espaço inferior para o conteúdo e a área segura. O FAB continua disponível nos fluxos que se beneficiam de uma ação sobre o mapa. A Agenda administrativa usa o botão textual no fluxo da página.

Verifique foco visível, ordem de teclado, alvos, nomes e hierarquia de títulos nas larguras de 360, 390, 768, 1280 e 1440 px. Teste legibilidade com texto ampliado, conteúdo longo e temas alternativos. O CSS global reduz animações quando `prefers-reduced-motion` está ativo. Os testes da paleta verificam contraste de texto, bordas e foco em temas predefinidos e amostras personalizadas. Combine esses testes com navegação manual e verificação das superfícies reais. Use a [WCAG 2.2](https://www.w3.org/TR/WCAG22/) como referência para a revisão.
