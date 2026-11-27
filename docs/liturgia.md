# Liturgia diária

O destaque consulta `GET /api/v1/liturgy/today` da paroquial-api. A API usa a [Liturgia Diária v2](https://github.com/Dancrf/liturgia-diaria/blob/main/docs/v2/README.md), consultando uma data explícita no fuso `America/Sao_Paulo`.

O contrato contém `data` (YYYY-MM-DD), `referencia` (primeiro evangelho disponível), `liturgia`, `cor` e `trecho` opcional. O servidor valida a resposta e sua data, mantém cache em memória por dia e compartilha consultas simultâneas. Cada instância tem seu próprio cache. Falhas ou timeout de oito segundos retornam HTTP 503; dados de dias anteriores nunca são usados como leitura de hoje.

`trecho` é extraído literalmente de `leituras.evangelho[0].texto`: quando há marcadores numéricos e o versículo final tem de 24 a 160 caracteres, ele é utilizado. Caso contrário, usa-se o início do texto, até 160 caracteres, privilegiando frases completas; uma frase maior é cortada em uma palavra e recebe reticências. Retiram-se números de versículos e delimitadores de aspas e normalizam-se espaços. As palavras não são reescritas: não há reflexão ou paráfrase gerada por IA. Texto ausente, vazio ou com HTML não gera trecho: o card destaca a referência. Quando há alternativas de Evangelho, mantém-se a primeira opção do provedor. O trecho é uma prévia automática, não uma frase selecionada editorialmente pela CNBB.

A cor vem diretamente de `cor`, da celebração efetiva retornada pelo provedor; não é inferida pelo nome do tempo litúrgico. A API comunitária não identifica a CNBB como origem em sua resposta: o nome acessível do link identifica a CNBB como destino oficial, sem atribuir indevidamente a ela os dados recebidos.

## Componente e organização

`DailyLiturgyCard.tsx` concentra data em São Paulo, referência por extenso (Mateus, Marcos, Lucas e João), trecho em Fraunces, estados de carregamento/erro/indisponibilidade e uma única âncora cobrindo todo o card. O destino externo, o foco e a preferência por movimento reduzido são preservados. A versão compacta conserva apenas o ícone BookOpen do cabeçalho, a data, o trecho e a referência. Celebração, dia da semana e identificação extra da fonte foram retirados da apresentação. O rodapé tem contraste tonal, referência e CTA “Ler liturgia”, sem elementos interativos aninhados.

`daily-liturgy.css` define tokens locais para fundo, texto principal/secundário, ilustração, borda, hover, active e foco. As variantes são verde, roxo, branco, vermelho, rosa e preto; cores desconhecidas e estados sem dados usam superfície neutra. O conteúdo essencial não depende só da cor.

`HomeHighlights.tsx` mantém a liturgia permanente e o carrossel restrito aos comunicados. A partir de 1024px, a divisão é 60/40; abaixo disso, a liturgia ocupa uma linha e os comunicados ficam abaixo. Os controles pertencem apenas ao carrossel e pausam na interação/foco, respeitando movimento reduzido.

No web, o modo de lançamento passa essa rota para a API real, inclusive com MSW ativo. Os mocks continuam disponíveis para testes e modo de demonstração. O card atualiza a consulta a cada minuto enquanto a página está aberta e mostra indisponibilidade quando a consulta falha.

## Desenvolvimento

Inicie a paroquial-api na porta 3000 e o web com `npm run dev`. O Vite encaminha a rota de liturgia para `http://localhost:3000`. Para outra origem, configure `PAROQUIAL_API_ORIGIN` no web e reinicie o Vite.

## Hospedagem

Configure `PAROQUIAL_API_ORIGIN` no web com a origem HTTPS da paroquial-api e faça um novo build/deploy. O rewrite de liturgia é global e não exige `VITE_PAROQUIAL_API_TENANT`. A API precisa estar implantada com o módulo de liturgia. Fora do modo de lançamento, continua valendo `VITE_API_URL`.

## APIs pesquisadas

- [Dancrf/liturgia-diaria](https://github.com/Dancrf/liturgia-diaria): v2 estável, leituras, celebração e cor em português; escolhida pela estrutura documentada. Endpoint consultado com sucesso para 27/11/2026.
- [JosueSantos/api_liturgia_diaria](https://github.com/JosueSantos/api_liturgia_diaria): alternativa em português com fontes CNBB e Canção Nova e consulta por data; também respondeu à consulta de 27/11/2026.
- [cpbjr/catholic-readings-api](https://github.com/cpbjr/catholic-readings-api): referências e calendário em inglês, com contexto USCCB.

O provedor escolhido é comunitário. O link existente para a CNBB permanece disponível no card para leitura completa.
