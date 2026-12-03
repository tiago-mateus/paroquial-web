# Performance do Paroquial

## Ciclo 5.1 — Estabilização

### Protocolo de comparação

Os builds de produção preservados no Ciclo 5 foram servidos em novas origens de laboratório equivalentes. A comparação inclui a baseline anterior ao Ciclo 5, o Ciclo 5 com demonstração e com API local, e o ajuste 5.1 nos dois modos. O servidor local negociou HTTP/2 com TLS e serviu os mesmos tipos de artefato com Brotli. Isso aproxima a multiplexação de uma hospedagem moderna. A amostra mede loopback e fontes externas, sem CDN de produção, usuários reais ou CrUX.

O Lighthouse 13.7 e o Chrome headless foram executados em série. O perfil mobile usou 390 × 844, DPR 2, simulação de CPU 4×, latência de 150 ms e download de 1,6 Mbit/s. Cada repetição começa em contexto novo e a segunda navegação usa o mesmo contexto, com cache HTTP e registro do worker preservados. A ordem dos cenários gira a cada repetição. Os tiles, fontes do mapa e fotos configuradas continuaram nas origens reais, sujeitos à variabilidade de suas respostas. O renderizador de laboratório disponibiliza WebGL por software.

As tabelas usam **mediana [mínimo–máximo]**. LCP, CLS, TBT, FCP, Speed Index e pontuação vêm do Lighthouse. Execução JS usa o audit de execução e compilação de scripts. O JS registrado é o corpo de scripts atribuído ao navegador no audit de rede. Em páginas controladas pelo MSW, o protocolo pode registrar uma resposta de script como zero mesmo se o worker a buscou. Por isso há também uma reconstrução fria por arquivo local Brotli e, separadamente, o orçamento gzip pela janela de primeira informação útil. O cache aquecido pode reportar zero de transferência sem que o custo de execução desapareça. TBT é uma métrica de bloqueio de laboratório. [Definição de TBT](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time) · [Definição de Speed Index](https://developer.chrome.com/docs/lighthouse/performance/speed-index)

O cenário integrado usa o mesmo conjunto de dados paroquiais, porém recebe respostas da API local em vez do worker de demonstração. Para o Dashboard integrado do Ciclo 5, a primeira rodada usou uma resposta de análises sem o campo obrigatório `periodDays`. O grupo válido foi coletado novamente com o mesmo formato de resposta usado no build 5.1.

### Causas e alterações

- **Igrejas.** Nos traces de navegação fria, a cartografia concentrou o maior tempo de script. Uma tarefa de animação atribuída ao chunk de MapLibre e Leaflet consumiu 321 ms na baseline, e a montagem React do mapa alcançou 106 ms no trace inicial do Ciclo 5. O carregamento do worker e os tiles aparecem separadamente. A abertura anterior ajustava a visão geral e depois voava até a igreja, mesmo no primeiro acesso. Mudanças na altura do carrossel repetiam o voo e o adaptador vetorial atualizava durante o movimento. A câmera parte da posição final antes da montagem da camada vetorial, preserva a animação nas mudanças explícitas de seleção e ajusta a geometria sem reiniciá-la. Marcadores públicos sem agrupamento deixam de acompanhar `zoomend`. A busca e o cartão continuam disponíveis durante o carregamento do mapa.
- **Links.** Na amostra fria por HTTP/2 do Ciclo 5, os módulos da página e dos templates começaram entre 150 e 151 ms e terminaram até 182 ms. As consultas de paróquia e canais começaram em 505 e 514 ms. O custo crítico observado era a espera pela montagem React depois da inicialização dos dados, mesmo com o código já baixado. As consultas agora começam no bootstrap da rota, depois que o transporte está pronto, com as mesmas chaves usadas na interface. O navegador continua baixando dependências via `modulepreload` em paralelo. Não foi adotado um novo agrupamento de chunks.
- **Início público.** A foto da igreja de 822 × 537 px foi o último candidato LCP observado no trace frio. Já tinha prioridade alta e dimensões da região reservadas. Seu URL é conhecido após a consulta à paróquia, que começava em 515 ms no trace do Ciclo 5. O início reutiliza a antecipação dessa consulta. Formato, arquivo e fontes foram preservados.
- **Dashboard.** No trace do Ciclo 5, o preenchimento de Hoje deslocou o início de Precisa de atenção de 359 para 637 px. Essa mudança respondeu por 0,306 do CLS. Próximos dias, Comunicação e Resumo também se moveram quando consultas paralelas terminaram em instantes diferentes. Os atalhos e o cabeçalho continuam visíveis. O painel mostra um carregamento localizado seguido de uma única montagem da visão operacional. As consultas continuam paralelas, incluindo Acessos, que pode carregar enquanto a programação está pendente. O aviso urgente permanece acima da programação. O painel não reserva altura proporcional a um número estimado de eventos.

| Marco no primeiro trace frio da demonstração | Ciclo 5 | Ciclo 5.1 |
| --- | ---: | ---: |
| Links · início da consulta à paróquia | 505 ms | 285 ms |
| Links · início da consulta aos canais | 514 ms | 286 ms |
| Links · início do download da foto | 886 ms | 613 ms |
| Início · início da consulta à paróquia | 515 ms | 328 ms |
| Início · início do download da foto | 865 ms | 630 ms |

Esses marcos vêm da navegação capturada, sem a modelagem dos tempos do Lighthouse. Eles ilustram a cadeia causal. As tabelas de distribuição usam as repetições completas.

### Resultados principais

- **Igrejas.** A queda histórica de 84 para 62 não se reproduziu ao comparar a baseline e o Ciclo 5 de demonstração no mesmo protocolo. As medianas frias por HTTP/2 foram 65 e 72. O 5.1 ficou em 71 na demonstração e manteve 62 no integrado. Na demonstração, os pedidos frios de tiles vetoriais passaram de oito para seis e a mediana de execução atribuída ao chunk da cartografia caiu de 1.463 para 833 ms. No integrado, passou de 1.482 para 814 ms. O TBT total frio ficou de 952 a 1.014 ms na demonstração e de 1.066 a 1.069 ms no integrado. O custo residual da renderização vetorial ainda é relevante e o resultado de TBT não indica aceleração global em cache frio.
- **Links.** Em HTTP/2 frio, as requisições na demonstração caíram de 29 para 28. O TBT mediano passou de 306 para 188 ms e o LCP ficou em torno de 2,7 s. No integrado, o JS inicial permaneceu em cerca de 133,6 kB gzip. A pontuação fria integrada variou de uma mediana de 91 para 90. Em HTTP/1.1, a contagem também caiu de 29 para 28. O TBT frio foi de 285 para 237 ms, enquanto o LCP foi de 2,91 para 3,06 s. A antecipação das consultas aparece no trace, e o efeito em LCP depende do perfil.
- **Início.** O Ciclo 5 de demonstração ficou acima da baseline em cache frio, com medianas de 89 e 80. O 5.1 alcançou 92 na demonstração. O resultado do experimento não confirma a regressão histórica de quatro pontos.
- **Dashboard.** O CLS ficou em 0 em todas as amostras frias e aquecidas do 5.1 nos dois modos. No Ciclo 5 de demonstração, a mediana anterior era 0,315 em ambos. O carregamento conjunto pode esperar pela consulta mais lenta da visão operacional. Os atalhos continuam disponíveis e as falhas preservam os caminhos de recuperação.

### Decisões descartadas

Foram mantidos o estilo vetorial, a cartografia condicional e os workers originais. O trabalho concentra-se no ajuste da câmera inicial e nas renderizações de marcadores. Limitar a qualidade do canvas, atrasar o mapa por temporizador e pré-aquecer workers em outras rotas alterariam custo ou qualidade para usuários sem evidência de benefício. O agrupamento global de chunks continua descartado. Fotos externas e tipografia não foram substituídas.

### Arquivos e traces do 5.1

| Área | Arquivos |
| --- | --- |
| Inicialização pública | `src/main.tsx`, `src/shared/hooks/usePublicTenant.ts`, `src/shared/hooks/publicLinksOptions.ts`, `src/features/links/PublicLinksPage.tsx` |
| Mapa | `src/features/churches/ChurchesMapInner.tsx`, `src/features/churches/ChurchMapMarkers.tsx` |
| Dashboard | `src/features/admin/AdminDashboardPage.tsx`, `src/features/admin/AdminDashboardPage.test.tsx` |

Os traces exportados da demonstração fria têm prefixo `demo-` para o Ciclo 5 e `demo51-` para o Ciclo 5.1. Em Igrejas, inspecione os frames do chunk `ChurchLightMapLayer`, os eventos do worker e a sequência de tiles. No Dashboard, abra a trilha de layout shifts e compare o deslocamento de Precisa de atenção. Em Links e Início, as marcas `paroquial-useful` e os recursos de paróquia, canais, foto e fontes mostram a ordem de disponibilização. Os traces podem ser carregados no painel Performance do Chrome DevTools. [Documentação do DevTools](https://developer.chrome.com/docs/devtools/performance/overview)

### Validação técnica do 5.1

- Build aprovado. Permanecem os avisos de tamanho da cartografia e de anotações do Zod.
- Lint aprovado, com o aviso existente de Fast Refresh. `git diff --check` retornou zero, com avisos de conversão LF para CRLF definidos pelo ambiente Git do Windows.
- A suíte completa aprovou **302 testes em 46 arquivos**. O teste novo mantém os atalhos acessíveis durante a espera e verifica a montagem conjunta das seções do Dashboard.
- Em ambos os builds de produção, foram verificados um pedido de paróquia e um de canais em Links, a montagem de um mapa vetorial com marcadores, busca disponível, desmontagem ao sair da rota e abertura do Dashboard.

### Séries de laboratório

Foram **220 navegações válidas**, com cinco por combinação de rota, build e condição de cache. Os valores em colchetes mostram a variabilidade observada. Para pontuação, o maior é o melhor. Para tempos, contagens, bytes e CLS, o menor é o melhor. HTTP/2 é o protocolo principal. A tabela HTTP/1.1 usa Links nos dois builds de demonstração no mesmo perfil.

#### Igrejas

| Cenário | Cache | n | Pontos | LCP (ms) | CLS | TBT (ms) | FCP (ms) | SI (ms) | JS regist. (kB) | Exec. JS (ms) | Req. |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline anterior ao 5 | Frio | 5 | 65 [57–67] | 3.534 [3.526–3.693] | 0,000 [0,000–0,000] | 1.209 [1.067–2.877] | 959 [954–1.193] | 3.615 [3.608–4.549] | 373,4 [373,4–373,5] | 3.476 [3.309–4.373] | 28 [28–28] |
| Baseline anterior ao 5 | Aquecido | 5 | 75 [74–76] | 1.808 [1.695–1.842] | 0,000 [0,000–0,000] | 1.209 [1.151–1.420] | 840 [823–927] | 2.836 [2.735–2.861] | 0,0 [0,0–0,0] | 4.555 [4.327–4.811] | 28 [28–28] |
| Ciclo 5 demonstração | Frio | 5 | 72 [70–72] | 2.971 [2.957–3.087] | 0,000 [0,000–0,000] | 952 [908–1.053] | 903 [902–915] | 3.806 [3.489–3.923] | 236,0 [236,0–236,0] | 3.534 [3.501–3.608] | 48 [48–48] |
| Ciclo 5 demonstração | Aquecido | 5 | 78 [78–79] | 1.640 [1.595–1.804] | 0,000 [0,000–0,000] | 924 [862–930] | 761 [761–761] | 2.974 [2.936–3.017] | 0,0 [0,0–0,0] | 4.409 [4.331–5.072] | 48 [48–48] |
| Ciclo 5 integrado | Frio | 5 | 62 [61–64] | 4.277 [4.265–4.310] | 0,000 [0,000–0,000] | 1.066 [923–1.113] | 903 [902–925] | 3.480 [3.049–4.110] | 478,4 [478,4–478,4] | 2.711 [2.679–3.617] | 43 [41–43] |
| Ciclo 5 integrado | Aquecido | 5 | 78 [77–80] | 1.244 [1.136–1.508] | 0,000 [0,000–0,000] | 1.005 [868–1.122] | 761 [760–761] | 2.573 [2.533–2.676] | 0,0 [0,0–0,0] | 3.884 [3.655–3.977] | 43 [43–43] |
| Ciclo 5.1 demonstração | Frio | 5 | 71 [56–72] | 3.053 [2.975–3.471] | 0,000 [0,000–0,000] | 1.014 [982–3.682] | 902 [901–1.046] | 3.538 [3.384–5.900] | 236,4 [236,4–236,4] | 2.871 [2.786–6.198] | 46 [46–46] |
| Ciclo 5.1 demonstração | Aquecido | 5 | 79 [75–80] | 1.653 [1.574–1.689] | 0,000 [0,000–0,000] | 895 [787–1.236] | 775 [761–793] | 2.921 [2.732–2.931] | 0,0 [0,0–0,0] | 2.801 [2.727–3.195] | 46 [46–46] |
| Ciclo 5.1 integrado | Frio | 5 | 62 [55–63] | 4.282 [4.237–4.382] | 0,000 [0,000–0,000] | 1.069 [1.062–1.677] | 906 [902–986] | 3.161 [3.096–4.596] | 478,8 [478,8–478,8] | 2.009 [1.953–2.629] | 41 [41–41] |
| Ciclo 5.1 integrado | Aquecido | 5 | 78 [76–78] | 1.251 [1.221–1.463] | 0,000 [0,000–0,000] | 1.007 [984–1.162] | 761 [761–761] | 2.518 [2.423–2.644] | 0,0 [0,0–0,0] | 1.957 [1.870–2.105] | 41 [41–41] |

#### Links

| Cenário | Cache | n | Pontos | LCP (ms) | CLS | TBT (ms) | FCP (ms) | SI (ms) | JS regist. (kB) | Exec. JS (ms) | Req. |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline anterior ao 5 | Frio | 5 | 80 [77–82] | 3.334 [3.297–3.748] | 0,000 [0,000–0,000] | 477 [428–499] | 935 [928–941] | 1.767 [1.668–1.870] | 373,4 [373,4–373,4] | 1.082 [1.019–1.108] | 12 [12–12] |
| Baseline anterior ao 5 | Aquecido | 5 | 89 [87–90] | 1.292 [1.260–1.304] | 0,000 [0,000–0,000] | 439 [392–531] | 882 [797–905] | 1.841 [1.817–1.888] | 0,0 [0,0–0,0] | 1.019 [976–1.165] | 12 [12–12] |
| Ciclo 5 demonstração | Frio | 5 | 90 [88–93] | 2.705 [2.662–2.798] | 0,000 [0,000–0,000] | 306 [218–333] | 903 [902–911] | 1.574 [1.495–1.623] | 235,0 [235,0–235,0] | 1.155 [984–1.214] | 29 [29–29] |
| Ciclo 5 demonstração | Aquecido | 5 | 95 [95–96] | 1.094 [1.072–1.163] | 0,000 [0,000–0,000] | 253 [211–274] | 761 [761–793] | 1.593 [1.553–1.627] | 0,0 [0,0–0,0] | 1.009 [984–1.142] | 29 [29–29] |
| Ciclo 5 integrado | Frio | 5 | 91 [90–92] | 2.826 [2.821–2.931] | 0,000 [0,000–0,000] | 229 [213–285] | 903 [902–905] | 1.160 [1.146–1.242] | 135,7 [135,7–135,7] | 576 [536–591] | 25 [25–25] |
| Ciclo 5 integrado | Aquecido | 5 | 93 [91–97] | 1.099 [1.033–1.131] | 0,000 [0,000–0,000] | 316 [195–370] | 761 [761–761] | 1.300 [1.178–1.386] | 0,0 [0,0–0,0] | 583 [571–619] | 25 [25–25] |
| Ciclo 5.1 demonstração | Frio | 5 | 94 [91–94] | 2.703 [2.625–2.728] | 0,000 [0,000–0,000] | 188 [176–266] | 903 [900–903] | 1.290 [1.244–1.450] | 234,9 [234,9–234,9] | 979 [927–1.011] | 28 [28–28] |
| Ciclo 5.1 demonstração | Aquecido | 5 | 96 [95–99] | 1.112 [1.076–1.152] | 0,000 [0,000–0,000] | 218 [140–256] | 761 [761–780] | 1.337 [1.313–1.475] | 0,0 [0,0–0,0] | 940 [923–967] | 28 [28–28] |
| Ciclo 5.1 integrado | Frio | 5 | 90 [87–91] | 2.829 [2.805–2.838] | 0,000 [0,000–0,000] | 265 [252–369] | 905 [902–930] | 1.179 [1.082–1.287] | 135,6 [135,6–135,7] | 552 [528–580] | 24 [24–24] |
| Ciclo 5.1 integrado | Aquecido | 5 | 94 [88–95] | 1.160 [1.070–1.213] | 0,000 [0,000–0,000] | 295 [264–477] | 761 [761–761] | 1.203 [1.150–1.353] | 0,0 [0,0–0,0] | 546 [520–623] | 24 [24–24] |

#### Início público

| Cenário | Cache | n | Pontos | LCP (ms) | CLS | TBT (ms) | FCP (ms) | SI (ms) | JS regist. (kB) | Exec. JS (ms) | Req. |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline anterior ao 5 | Frio | 5 | 80 [79–81] | 3.394 [3.369–3.396] | 0,000 [0,000–0,000] | 464 [458–507] | 995 [986–1.001] | 1.527 [1.456–1.654] | 373,4 [373,4–373,4] | 1.089 [1.054–1.186] | 14 [14–14] |
| Baseline anterior ao 5 | Aquecido | 5 | 87 [86–90] | 1.445 [1.395–1.459] | 0,000 [0,000–0,007] | 514 [424–558] | 947 [935–958] | 1.732 [1.635–1.804] | 0,0 [0,0–0,0] | 1.097 [1.064–1.162] | 14 [14–14] |
| Ciclo 5 demonstração | Frio | 5 | 89 [88–91] | 2.814 [2.782–2.876] | 0,000 [0,000–0,000] | 310 [261–334] | 905 [902–912] | 1.555 [1.426–1.574] | 238,0 [238,0–238,1] | 1.185 [1.122–1.269] | 37 [37–37] |
| Ciclo 5 demonstração | Aquecido | 5 | 93 [88–95] | 1.172 [1.154–1.235] | 0,000 [0,000–0,000] | 303 [254–481] | 761 [760–800] | 1.656 [1.566–1.713] | 0,0 [0,0–0,0] | 1.151 [1.122–1.250] | 37 [37–37] |
| Ciclo 5 integrado | Frio | 5 | 85 [83–87] | 2.984 [2.970–3.065] | 0,000 [0,000–0,007] | 392 [345–464] | 902 [901–904] | 1.397 [1.238–1.595] | 138,3 [138,3–138,3] | 742 [726–799] | 33 [33–33] |
| Ciclo 5 integrado | Aquecido | 5 | 93 [83–93] | 1.164 [1.121–1.356] | 0,000 [0,000–0,007] | 329 [303–698] | 761 [760–761] | 1.317 [1.295–1.712] | 0,0 [0,0–0,0] | 713 [694–779] | 33 [33–33] |
| Ciclo 5.1 demonstração | Frio | 5 | 92 [90–93] | 2.713 [2.702–2.887] | 0,007 [0,007–0,007] | 231 [210–271] | 902 [900–902] | 1.359 [1.268–1.437] | 238,4 [238,4–238,5] | 1.150 [1.108–1.213] | 37 [37–37] |
| Ciclo 5.1 demonstração | Aquecido | 5 | 94 [88–97] | 1.165 [1.150–1.285] | 0,007 [0,007–0,007] | 275 [210–479] | 761 [760–793] | 1.525 [1.414–1.688] | 0,0 [0,0–0,0] | 1.155 [1.103–1.228] | 37 [37–37] |
| Ciclo 5.1 integrado | Frio | 5 | 85 [85–87] | 2.906 [2.896–2.914] | 0,000 [0,000–0,007] | 404 [340–429] | 904 [902–930] | 1.397 [1.283–1.554] | 138,7 [138,7–138,7] | 730 [717–768] | 33 [33–33] |
| Ciclo 5.1 integrado | Aquecido | 5 | 92 [91–93] | 1.197 [1.141–1.217] | 0,000 [0,000–0,000] | 357 [334–387] | 761 [761–869] | 1.332 [1.279–1.392] | 0,0 [0,0–0,0] | 717 [700–737] | 33 [33–33] |

#### Dashboard

| Cenário | Cache | n | Pontos | LCP (ms) | CLS | TBT (ms) | FCP (ms) | SI (ms) | JS regist. (kB) | Exec. JS (ms) | Req. |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline anterior ao 5 | Frio | 5 | 65 [44–68] | 3.236 [3.214–3.678] | 0,315 [0,251–0,337] | 487 [430–2.076] | 983 [972–1.716] | 1.351 [1.254–2.962] | 373,5 [373,4–373,5] | 1.282 [1.205–1.788] | 14 [14–14] |
| Baseline anterior ao 5 | Aquecido | 5 | 71 [67–75] | 1.282 [1.233–1.363] | 0,316 [0,315–0,316] | 506 [400–679] | 834 [826–850] | 1.440 [1.298–1.728] | 0,0 [0,0–0,0] | 1.152 [1.122–1.310] | 14 [14–14] |
| Ciclo 5 demonstração | Frio | 5 | 74 [72–75] | 2.646 [2.633–2.689] | 0,315 [0,250–0,316] | 382 [322–384] | 922 [914–925] | 1.353 [1.253–1.562] | 261,8 [261,8–261,9] | 1.732 [1.542–1.952] | 42 [42–42] |
| Ciclo 5 demonstração | Aquecido | 5 | 76 [74–83] | 1.396 [1.347–1.412] | 0,315 [0,251–0,316] | 341 [233–410] | 774 [772–778] | 1.520 [1.377–1.541] | 0,0 [0,0–0,0] | 1.720 [1.670–1.865] | 42 [42–42] |
| Ciclo 5 integrado | Frio | 5 | 76 [74–79] | 2.280 [2.255–2.307] | 0,316 [0,315–0,316] | 311 [217–354] | 903 [902–941] | 1.267 [1.105–1.363] | 185,3 [185,3–185,3] | 933 [839–1.073] | 38 [38–38] |
| Ciclo 5 integrado | Aquecido | 5 | 81 [76–82] | 1.374 [1.223–1.474] | 0,316 [0,251–0,316] | 299 [173–345] | 761 [761–761] | 1.289 [1.103–1.380] | 0,0 [0,0–0,0] | 887 [689–1.017] | 38 [38–38] |
| Ciclo 5.1 demonstração | Frio | 5 | 90 [86–91] | 2.641 [2.607–2.657] | 0,000 [0,000–0,000] | 298 [287–425] | 905 [903–949] | 1.290 [1.263–1.427] | 262,3 [262,3–262,3] | 1.646 [1.486–1.940] | 41 [41–41] |
| Ciclo 5.1 demonstração | Aquecido | 5 | 90 [89–94] | 1.333 [1.307–1.368] | 0,000 [0,000–0,000] | 402 [299–448] | 762 [762–764] | 1.587 [1.558–1.696] | 0,0 [0,0–0,0] | 1.671 [1.590–1.859] | 41 [41–41] |
| Ciclo 5.1 integrado | Frio | 5 | 90 [86–91] | 2.269 [2.212–2.292] | 0,000 [0,000–0,000] | 362 [325–500] | 903 [902–906] | 1.236 [1.115–1.349] | 185,4 [185,4–185,4] | 912 [843–1.021] | 37 [37–37] |
| Ciclo 5.1 integrado | Aquecido | 5 | 94 [88–96] | 1.398 [1.302–1.508] | 0,000 [0,000–0,000] | 291 [245–464] | 761 [760–761] | 1.269 [1.255–1.468] | 0,0 [0,0–0,0] | 905 [801–1.003] | 37 [37–37] |

#### Links em HTTP/1.1

| Cenário | Cache | n | Pontos | LCP (ms) | CLS | TBT (ms) | FCP (ms) | SI (ms) | JS regist. (kB) | Exec. JS (ms) | Req. |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ciclo 5 demonstração | Frio | 5 | 89 [85–90] | 2.905 [2.872–2.945] | 0,000 [0,000–0,000] | 285 [261–409] | 905 [904–959] | 1.568 [1.535–1.998] | 239,0 [239,0–239,0] | 1.095 [1.067–1.173] | 29 [29–29] |
| Ciclo 5 demonstração | Aquecido | 5 | 95 [93–96] | 1.053 [1.040–1.067] | 0,000 [0,000–0,000] | 260 [212–317] | 611 [610–611] | 1.590 [1.534–1.643] | 0,0 [0,0–0,0] | 1.088 [978–1.161] | 29 [29–29] |
| Ciclo 5.1 demonstração | Frio | 5 | 90 [89–90] | 3.056 [3.045–3.137] | 0,000 [0,000–0,000] | 237 [212–255] | 905 [903–935] | 1.305 [1.281–1.381] | 238,7 [238,7–238,7] | 1.008 [977–1.022] | 28 [28–28] |
| Ciclo 5.1 demonstração | Aquecido | 5 | 95 [93–97] | 1.146 [1.088–1.159] | 0,000 [0,000–0,000] | 272 [183–320] | 624 [611–655] | 1.429 [1.289–1.475] | 0,0 [0,0–0,0] | 980 [866–1.166] | 28 [28–28] |

#### JS frio reconstruído das respostas locais

| Rota | Cenário | Corpo Brotli (kB) | JS inicial gzip (kB) |
| --- | --- | ---: | ---: |
| Igrejas | Baseline anterior ao 5 | 863,4 [863,4–863,4] | — |
| Igrejas | Ciclo 5 demonstração | 726,1 [726,1–726,1] | — |
| Igrejas | Ciclo 5 integrado | 625,8 [625,8–625,8] | — |
| Dashboard | Baseline anterior ao 5 | 373,1 [373,1–373,1] | 379,4 [379,4–379,4] |
| Dashboard | Ciclo 5 demonstração | 284,1 [284,1–284,1] | 285,0 [285,0–285,0] |
| Links | Baseline anterior ao 5 | 373,1 [373,1–373,1] | 379,4 [379,4–379,4] |
| Links | Ciclo 5 demonstração | 234,3 [234,3–234,3] | 235,7 [235,7–235,7] |
| Links | Ciclo 5 integrado | 135,1 [135,1–135,1] | 133,6 [133,6–133,6] |
| Início público | Baseline anterior ao 5 | 373,1 [373,1–373,1] | 379,4 [379,4–379,4] |
| Início público | Ciclo 5 demonstração | 237,1 [237,1–237,1] | 238,8 [238,8–238,8] |
| Início público | Ciclo 5 integrado | 137,6 [137,6–137,6] | 136,3 [136,3–136,3] |
| Igrejas | Ciclo 5.1 demonstração | 726,6 [726,6–726,6] | — |
| Igrejas | Ciclo 5.1 integrado | 626,2 [626,2–626,2] | — |
| Dashboard | Ciclo 5.1 demonstração | 284,2 [284,2–284,2] | 285,0 [285,0–285,0] |
| Dashboard | Ciclo 5.1 integrado | 184,5 [184,5–184,5] | 182,3 [182,3–182,3] |
| Links | Ciclo 5.1 demonstração | 234,2 [234,2–234,2] | 235,7 [235,7–235,7] |
| Links | Ciclo 5.1 integrado | 135,1 [135,1–135,1] | 133,6 [133,6–133,6] |
| Início público | Ciclo 5.1 demonstração | 237,5 [237,5–237,5] | 239,3 [239,3–239,3] |
| Início público | Ciclo 5.1 integrado | 138,0 [138,0–138,0] | 136,7 [136,7–136,7] |
| Dashboard | Ciclo 5 integrado | 184,4 [184,4–184,4] | 182,3 [182,3–182,3] |
## Ciclo 5 — Protocolo original

1. Gere um build de produção com `npm run build` e preserve o `dist` da baseline antes de fazer alterações. Para identificar os módulos de cada chunk localmente, gere um segundo build com `npx vite build --sourcemap --outDir <diretório-temporário>`. Mantenha os mapas de código fora dos artefatos publicados.
2. Sirva o build e a API de teste na mesma origem HTTP pelo loopback. O laboratório do Ciclo 5 entregou HTML, CSS e JS em Brotli e usou os handlers de demonstração do repositório e uma sessão de teste fixa. O navegador executou o mesmo bundle que seria publicado. Nenhuma escrita foi feita em produção.
3. Em Chrome, abra cada rota em um contexto novo, desative o cache HTTP e use o mesmo perfil antes e depois. Neste ciclo o CDP usou 390 × 844 px, DPR 2, toque, CPU 4×, latência de 150 ms e download de 1,6 Mbit/s. A contagem de respostas inclui as registradas na página até 850 ms de rede ociosa, com limite de 9 s de observação após o conteúdo inicial. Requisições de workers podem aparecer em alvos separados. Use `ScriptDuration` no mesmo intervalo para comparar execução no thread principal.
4. Some os tamanhos dos JS locais concluídos até 250 ms depois do primeiro elemento útil observável da rota. O elemento foi o título ou, no login, o campo de e-mail. Algumas rotas exibem o título antes dos dados. O critério exclui recursos que terminam depois dessa janela, como o mapa, e separa peso inicial de peso total. Use kB decimais e comprima cada arquivo separadamente com gzip e Brotli. Exclua `.map` dos totais.
5. Use também Lighthouse em navegações separadas, com o perfil mobile padrão. A pontuação, LCP, CLS e TBT são medições de laboratório. TBT mede bloqueio da thread principal durante a carga. Para INP, registre interações representativas ou use métricas de campo. Para comparar tempos com confiança, repita as medições com a máquina ociosa e reporte a mediana. [Lighthouse e DevTools](https://developer.chrome.com/docs/devtools/lighthouse/) · [Total Blocking Time](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time)

## Baseline e comparação do build

Valores em kB decimais, como `minificado / gzip / Brotli`. O total inclui os arquivos estáticos publicados, com compressão calculada arquivo a arquivo.

| Artefato | Antes | Depois |
| --- | --- | --- |
| Build completo | 3.748,5 / 1.357,3 / 1.191,2 | 3.826,2 / 1.415,3 / 1.259,7 |
| JS total, incluindo workers | 2.994,4 / 873,6 / 719,0 | 3.071,5 / 931,0 / 786,9 |
| CSS inicial | 130,1 / 23,1 / 18,2 | 123,8 / 21,5 / 16,9 |
| Arquivo JS de entrada, sem dependências | 935,3 / 277,8 / 228,9 | 21,1 / 7,8 / 7,0 |
| Runtime React, Router e Query | dentro da entrada | 321,6 / 102,0 / 88,8 |
| MSW do lançamento | 312,8 / 101,6 / 84,2 | 306,0 / 99,7 / 82,6 |
| MapLibre, Leaflet e integração | 1.208,6 / 334,7 / 274,4 | 1.208,7 / 334,7 / 274,5 |
| Worker MapLibre | 516,8 / 150,5 / 123,7 | 516,8 / 150,5 / 123,7 |
| Editor de eventos | dentro da entrada | 52,9 / 18,5 / 16,8 |

O build cresceu 2,1% em bytes minificados. A economia é por navegação. O número de arquivos JS em `assets` passou de 8 para 72, incluindo módulos que só são requisitados em áreas específicas ou ao abrir uma funcionalidade.

### Chrome CDP, cache frio e rede limitada

| Rota | JS inicial antes | JS inicial depois | Redução gzip | Respostas HTTP | Primeiro elemento (s) | LCP (s) | CLS | Execução JS (ms) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Links | 1.248,1 / 379,4 / 313,0 | 723,0 / 235,7 / 201,3 | 38% | 12 → 29 | 4,06 → 6,20 | 4,23 → 6,57 | 0,000 → 0,000 | 861 → 1.529 |
| Início público | 1.248,1 / 379,4 / 313,0 | 721,2 / 238,8 / 204,0 | 37% | 14 → 37 | 3,59 → 4,15 | 3,88 → 4,70 | 0,007 → 0,008 | 803 → 1.511 |
| Agenda pública | 1.248,1 / 379,4 / 313,0 | 710,8 / 235,4 / 200,8 | 38% | 12 → 33 | 3,08 → 4,16 | 3,76 → 5,22 | 0,063 → 0,063 | 636 → 2.116 |
| Igrejas | 1.251,6 / 381,2 / 314,6 | 718,0 / 236,8 / 202,2 | 38% | 26 → 34 | 3,06 → 3,21 | 5,97 → 4,15 | 0,000 → 0,000 | 1.778 → 2.262 |
| Login | 1.248,1 / 379,4 / 313,0 | 465,6 / 148,4 / 129,7 | 61% | 6 → 15 | 2,86 → 4,12 | 2,88 → 4,16 | 0,000 → 0,000 | 394 → 1.132 |
| Dashboard | 1.248,1 / 379,4 / 313,0 | 876,6 / 285,0 / 244,9 | 25% | 14 → 42 | 3,27 → 4,82 | 3,29 → 4,12 | 0,315 → 0,365 | 726 → 1.798 |
| Agenda administrativa | 1.248,1 / 379,4 / 313,0 | 886,6 / 286,5 / 246,2 | 24% | 9 → 34 | 3,06 → 6,28 | 3,09 → 5,66 | 0,000 → 0,000 | 819 → 2.935 |
| Aparência | 1.248,1 / 379,4 / 313,0 | 972,9 / 312,6 / 269,1 | 18% | 11 → 43 | 3,66 → 14,22 | 3,71 → 14,33 | 0,001 → 0,001 | 721 → 4.790 |
| Landing comercial | 1.248,1 / 379,4 / 313,0 | 389,6 / 126,9 / 110,6 | 67% | 10 → 19 | 3,16 → 5,39 | 3,36 → 5,83 | 0,000 → 0,000 | 531 → 1.915 |
| Solicitação de assinatura | 1.248,1 / 379,4 / 313,0 | 483,0 / 156,8 / 137,1 | 59% | 6 → 20 | 2,93 → 6,67 | 2,94 → 6,75 | 0,000 → 0,000 | 436 → 3.547 |

A carga inicial em bytes caiu em todas as rotas do recorte. O número de respostas subiu na conexão local HTTP/1.1. Nessa passagem com rede e CPU limitadas, Igrejas teve LCP melhor e as demais rotas tiveram LCP maior. Aparência teve a maior variação. O CLS do Dashboard já excedia 0,1 e continuou acima do alvo. Os tempos refletem uma navegação por rota e variam com a conexão, as respostas das origens externas e a carga da máquina. A soma de layout shifts do CDP cobre apenas a janela observada.

Uma segunda passagem executou a baseline preservada e o build final em sequência. Links registrou LCP de **7,19 → 4,88 s**, e Aparência, **7,41 → 6,14 s**. O peso e as contagens permaneceram iguais aos da tabela. A inversão do resultado de tempo entre as duas passagens impede atribuir uma aceleração estável a essas rotas com esta amostra.

### Lighthouse mobile

Chrome 158 e Lighthouse 13.7.0. Os tempos abaixo vêm da simulação do Lighthouse e usam um perfil separado do CDP.

| Rota | Performance | LCP (s) | TBT (ms) | CLS |
| --- | --- | --- | --- | --- |
| Links | 93 → 92 | 3,21 → 2,80 | 73 → 202 | 0,000 → 0,000 |
| Início público | 93 → 89 | 3,24 → 2,91 | 60 → 297 | 0,000 → 0,007 |
| Igrejas | 84 → 62 | 3,38 → 3,49 | 331 → 2.043 | 0,000 → 0,000 |
| Landing comercial | 95 → 98 | 2,88 → 2,15 | 20 → 71 | < 0,001 → 0,000 |

A meta Lighthouse 90 ficou atendida em Links e na landing nesse build. O aumento de TBT em Igrejas merece nova avaliação com dispositivos reais e a distribuição de tiles usada em produção. O LCP medido é a maior pintura da janela, que pode representar o card ou a foto antes da pintura completa do mapa.

### Cenário totalmente integrado

Em um build de produção separado, as três flags de integração e o endereço de referência foram configurados com uma API local compatível. O browser não iniciou o MSW nem requisitou o worker de demonstração. O JS inicial medido foi **133,6 kB gzip em Links**, **136,3 kB em Início**, **132,8 kB na Agenda** e **133,7 kB em Igrejas**, antes da cartografia. Esses números cumprem a referência de 150 kB. O build com os dados de demonstração ainda excede essa referência. A configuração integrada muda a origem dos dados e não serve como comparação direta de tempo com a baseline de demonstração.

Nesse cenário, o Lighthouse mobile registrou 89 em Links, 86 em Início e 52 em Igrejas. O CDP registrou 25, 33, 29 e 29 respostas para Links, Início, Agenda e Igrejas respectivamente. A redução de bytes não se traduziu em LCP de 2,5 s nessas quatro páginas com a limitação de rede aplicada.

## Composição dos bundles

Na baseline, o JavaScript da entrada tinha React, React Router, TanStack Query, Zod, Lucide, Sonner, React Hook Form e o loader do Google Maps. Trazia código público, administrativo, de autenticação, assinatura e marketing. Leaflet, MapLibre e seu worker já estavam fora da entrada, mas focar ou apontar para Igrejas podia iniciar seu download em outra página. Em modo de lançamento, o MSW iniciava mesmo ao abrir Login ou a landing.

- As páginas carregam por rota. O shell público mantém a navegação durante a troca de página. O painel mantém o shell e a verificação de sessão. O editor de eventos carrega apenas quando há uma solicitação para abrir o formulário. O caminho de recuperação de chunks continua oferecendo recarregamento, com a proteção existente contra recargas automáticas no painel.
- React, o roteador e o cache de consultas compartilham um chunk de runtime. Os ícones ficam em um chunk reutilizável. O código de apresentação comercial e seu CSS específico saem da entrada paroquial. O build agrupa explicitamente os componentes leves compartilhados, os modelos de links e os controles administrativos. A tentativa de agrupamento automático por tamanho foi descartada após a análise do grafo mostrar módulos administrativos e comerciais carregados junto de Links. [Configuração de chunks do Rollup](https://rollupjs.org/configuration-options/#output-manualchunks)
- O MSW do lançamento continua atendendo recursos de demonstração ou ainda em migração. Login e páginas comerciais do lançamento seguem direto. Uma instalação com perfil e canais integrados e as flags de eventos, igrejas e destaques ativas usa a API, inclusive em endereços renomeados. Os testes e o modo de desenvolvimento com simulação de cadastro conservam seus handlers.
- O tema valida e normaliza os mesmos três hexadecimais sem trazer Zod para a entrada visual. Zod continua nos fluxos que usam seus schemas. No grafo gerado pelo lockfile, React, Leaflet e MapLibre têm uma cópia cada. A versão adicional de Zod vem de uma dependência transitiva da Vercel e não apareceu nos chunks de navegador inspecionados.
- A consulta dos links começa em paralelo com a da paróquia. As chaves do cache continuam por paróquia e por intervalo. A agenda preserva dados anteriores apenas ao trocar o período da mesma paróquia. Consultas de eventos em navegação usam o sinal de cancelamento do TanStack Query, e as invalidações após gravações continuam no fluxo existente.

## Imagens, fontes e cartografia

- Manrope variável tem 24,8 kB e Fraunces variável, 67,3 kB (WOFF2). Ambas usam `font-display: swap`. A landing medida requisita apenas Manrope. Não foi adicionado um preload global de fontes. As capturas comerciais continuam em WebP. A imagem LCP de links e início na paróquia de teste foi a foto externa de 822 × 537 px. A capa pública recebe prioridade alta e mantém sua geometria reservada. Imagens secundárias já elegíveis continuam carregando sob demanda. Não houve transcodificação de imagens de paróquias ou geração de variantes a partir de URLs externas.
- O mapa abre depois que há coordenadas para renderizar. A busca, a seleção da igreja e o trajeto são independentes do canvas. Foi mantido o estilo vetorial existente, o worker separado e a alternativa raster em caso de falha. A análise dos sourcemaps confirmou que o worker e o módulo da interface contêm partes distintas de MapLibre. Leaflet continua removendo a instância ao desmontar. O código mantém a remoção dos listeners de redimensionamento, vetores e temporizadores. [Integração MapLibre com Vite](https://maplibre.org/maplibre-gl-js/docs/#installation)

## Critérios para futuras alterações

- Em navegação fria de Links, confirme no DevTools que rotas administrativas, comerciais, mapas e seus workers permanecem fora da carga, inclusive ao focar um item da navegação. Verifique separadamente uma configuração integrada e uma com dados de demonstração.
- Ao adicionar divisão de código, revise a quantidade de requisições e a cascata além do peso. Use os fallbacks atuais para carregamento e falha de chunk. Revalide voltar, links diretos, sessão administrativa e troca de paróquia com uma consulta pendente.
- Acompanhe a referência de 150 kB gzip de JS público inicial, 2,5 s de LCP, 0,1 de CLS e Lighthouse mobile 90. Mapeie a diferença entre dados do laboratório e uso real. Evite tratar um resultado isolado como limite de CI. A meta de INP de 200 ms precisa de dados de interação comparáveis.
- Arquivos de origem com URL externa, distribuição de tiles, cache persistente e mudança de biblioteca exigem uma avaliação própria. Não foram feitas mudanças de cache persistente nem pré-aquecimento de workers.

## Oportunidades de backend

- Avaliar distribuição responsiva das fotos publicadas, com tamanhos e formatos negociados, autorização nos uploads e invalidação após a edição.
- Medir latência e limites das consultas por intervalo da agenda e o custo dos endpoints de dados do painel. Perfis de produção podem justificar agregação e cabeçalhos de cache para dados públicos com isolamento por paróquia. Qualquer cache de dados administrativos exige avaliação separada.

## Qualidade técnica

- Build de produção aprovado, com avisos de anotações do Zod e do tamanho da cartografia. Lint sem erros, com o aviso existente de Fast Refresh em `SubscriptionShell.tsx`.
- Suíte completa passou de 296 para 301 testes em 46 arquivos. A cobertura nova inclui normalização estrita do tema, escolha do transporte no lançamento e isolamento da agenda durante uma troca de paróquia com resposta pendente.
- No navegador, a abertura inicial de Links preservou o modelo e o tema da paróquia. O mapa montou ao entrar em Igrejas e desmontou ao sair. A agenda trouxe o editor sob demanda e restaurou foco. O bloqueio de chunks confirmou a recuperação da rota e a busca disponível quando o mapa falha. O atraso do módulo de Links confirmou o estado de carregamento seguido do conteúdo.
- A amostra não inclui INP de campo, profiling da renderização por componente ou uma série de snapshots de heap. Não há base para aplicar memoização generalizada nem afirmar que o custo do mapa deixou de ser relevante.

## Arquivos deste ciclo

| Área | Arquivos |
| --- | --- |
| Build e entrada | `vite.config.ts`, `src/main.tsx` |
| Rotas e carregamento | `src/app/router.tsx`, `routes.tsx`, `RouteLoading.tsx`, `LaunchDataBoundary.tsx`, `launchData.ts`, `src/features/admin/AdminLayout.tsx` |
| Demonstração e integração | `src/mocks/browser.ts`, `launchBrowser.ts`, `handlers/index.ts`, `handlers/dataHandlers.ts`, `src/shared/lib/needsLaunchMocks.ts`, `needsLaunchMocks.test.ts` |
| Tema e aparência | `src/shared/theme/palette.ts`, `palette.test.ts`, `src/features/admin/AdminContentPage.tsx`, `AdminThemePage.tsx` |
| Links, fotos e navegação | `src/features/links/PublicLinksPage.tsx`, `templates/InstitutionalLayout.tsx`, `src/features/home/HomeHeader.tsx`, `src/shared/components/BottomNavigation.tsx`, `CoverImage.tsx`, `PublicPageCover.tsx` |
| Mapa | `src/features/churches/PublicChurchesPage.tsx`, `ChurchesMap.tsx`, `ChurchesMapInner.tsx`, `churchMapLoading.ts` |
| Agenda e consultas | `src/features/calendar/AdminCalendarPage.tsx`, `AdminCalendarPage.test.tsx`, `PublicCalendarPage.tsx`, `src/shared/api/events.ts` |
