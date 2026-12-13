# Business Empire — From Zero to Billionaire

Construa empresas. Domine mercados. Transforme conhecimento em poder econômico.

Jogo de estratégia em português para navegador desktop. A carreira começa em São Paulo, com R$ 20 mil na dificuldade Normal. Construa sua rede e tente chegar a R$ 1 milhão de patrimônio líquido consolidado. A empresa pode continuar depois dessa meta.

## Versão 0.9.0 • Dificuldade, áudio e acessibilidade

[**Baixar Business Empire 0.9.0 em HTML**](https://github.com/Muziriloooo/JOGOTOOP/raw/refs/heads/main/downloads/Business-Empire-0.9.0.html) · [Código-fonte em ZIP](https://github.com/Muziriloooo/JOGOTOOP/archive/refs/tags/v0.9.0.zip) · [Notas da versão](https://github.com/Muziriloooo/JOGOTOOP/releases/tag/v0.9.0)

Salve o HTML no computador e abra o arquivo no navegador. Para usar a [partida de exemplo](https://github.com/Muziriloooo/JOGOTOOP/raw/refs/heads/main/examples/Ipe-Realista.json), baixe o JSON e importe pelo menu do jogo.

Para gerar o jogo portátil, execute `npm ci` e `npm run portable` com Node.js 24. Abra `dist/Business-Empire.html` no navegador. Exporte sua carreira antes de trocar de versão.

Para experimentar a fase 9, use **Carregar jogo → Importar carreira** e escolha [Ipe-Realista.json](examples/Ipe-Realista.json). A loja está aberta no Centro e o relógio começa pausado. Há uma ordem de café quase pronta e 65 unidades de mel a caminho.

1. Em **Crédito → Capital próprio**, simule um aporte de R$ 2.000 e compare o saldo livre projetado com a reserva pessoal. Confirme para transferir o dinheiro ou volte para avaliar o crédito emergencial.
2. Em **Configurações**, ajuste texto, contraste, animações, pausa automática e atalhos. Na aba **Áudio**, cada categoria pode ser silenciada com volume zero. A música começa após uma interação com a página.
3. Retome com **1**, visite a fábrica e avance até a conclusão do lote. Em **Cidade**, acompanhe a iluminação ao fim do dia. O modo econômico limita o desenho do cenário a cerca de 20 quadros por segundo.
4. Para comparar condições iniciais, crie uma nova carreira. As dificuldades Iniciante, Normal, Realista e Especialista começam respectivamente com R$ 25 mil, R$ 20 mil, R$ 18 mil e R$ 16 mil. A escolha também muda aluguel, sazonalidade da procura, concorrência e exigência patrimonial para financiamento.

## Gestão e novos negócios

Para testar a fase 8, abra **Carregar jogo → Importar carreira**, escolha [Ipe-Estrategia.json](examples/Ipe-Estrategia.json) e abra **Gestão** na barra lateral. Role a barra para baixo se necessário. As ações da padaria, do software e dos projetos afetam a matriz, inclusive ao visitar outra loja.

1. Em **Demanda**, escolha Azeite extra, 7 dias e China. Compare as faltas previstas até a entrega. A Serra repõe cinco unidades agora. A cooperativa oferece um custo por unidade menor, mas chega em dois dias.
2. Em **Padaria**, tente superar R$ 100 de margem sem exceder a capacidade. Confira a solução depois de confirmar a produção. Cada turno consome recursos e gera receita imediata.
3. Em **Projetos**, confira o retrabalho da primeira etapa de eficiência energética. Avance até o marco e aprove as duas etapas restantes. Compare turnos semelhantes em **Impacto**.
4. Em **SaaS**, acompanhe os 17 clientes até o vencimento. Se o mês fechar antes, retorne após conferir a DRE. Adquira mais clientes ou mantenha a renovação automática.
5. Em **História**, administre a Loja Horizonte por três rodadas. Tente preservar 100 fichas e refaça o exercício para avaliar outro preço. As referências e hipóteses estão no [modelo econômico](ECONOMY_MODEL.md#cenários-históricos).

## Internacionalização

Para testar a fase 7, abra **Carregar jogo → Importar carreira** e selecione [Ipe-Global.json](examples/Ipe-Global.json). Em **Exterior → Rotas**, use **Avançar até a chegada** três vezes. Confira a fatura do mel argentino, a entrega de café na filial e o recebimento da exportação para Miami. Compare a variação cambial das duas faturas e consulte **Filiais → Ver balanços**.

1. Em **Exterior**, selecione um destino no mapa ou no menu. O gráfico mostra 30 dias de câmbio fictício. Brasil é a origem das operações.
2. Em **Importar**, escolha o produto e a quantidade. Compare o custo com a Serra e, se houver fábrica, com a produção própria. A matriz precisa ter espaço para receber o lote. O frete, o seguro e a tarifa saem do caixa no embarque.
3. Em **Exportar**, venda itens da matriz para um comprador externo. Confira a margem, o prazo e o custo de travar a cotação. É possível ter uma compra e uma venda em trânsito simultaneamente.
4. Após o primeiro mês, abra uma unidade em **Filiais**, envie estoque e ajuste os preços. Compare o caixa local com o da matriz antes de enviar dinheiro ou repatriar recursos.
5. Em **Conselho**, escolha seu cargo, contrate um executivo e avalie o plano de reposição. Se aprovar, defina um limite de gasto em transporte. Consulte a auditoria ou revogue a autorização a qualquer momento.

## Mercado financeiro

Para experimentar a fase 6, abra **Carregar jogo → Importar carreira** e escolha [Grupo-Ipe.json](examples/Grupo-Ipe.json). Entre em **Mercado → Holding**. A Bento Entregas está sob controle há 30 dias. Receba R$ 100 em dividendos e compare o caixa de cada empresa com o grupo em **Ver consolidado**. Exporte uma cópia antes de testar a venda e a incorporação da mesma empresa.

- **Mercado → Bolsa** abre a Business Exchange. Escolha Matriz ou Pessoal e consulte o histórico de 30 dias. Ao comprar ou vender, confira o preço total com corretagem e o limite diário.
- **Renda fixa** mostra o valor no vencimento e o caixa que sobra para o fechamento. Um resgate antecipado cobra 1% do principal.
- **Carteira** reúne as posições, o resultado, as distribuições ao titular e a missão Financiar o crescimento. Para investir como pessoa física, reserve até R$ 10 mil ao abrir a empresa ou distribua parte dos lucros após um fechamento. A carteira pessoal fica fora do patrimônio da campanha.
- **Holding** permite registrar o grupo, auditar um negócio, propor um preço pelo controle, aportar recursos e receber dividendos. A venda e a incorporação ficam disponíveis após 30 dias e pedem confirmação. Consulte também os lotes de liquidação judicial.
- **Projetos** compara o investimento informado com um cenário de economia mensal 20% menor. Alterar os valores nessa tela preserva o caixa.

Todos os ativos e emissores são fictícios. A simulação usa a semente da carreira e funciona sem cotações externas.

## Estratégia e carreira

- **Nova carreira → Explorar cidade → Primeiro emprego** abre a trajetória de 12 projetos remunerados. Guarde 20% de cada pagamento e consulte as indicações dos seus contatos. Você pode abrir a loja a qualquer momento e encerrar a etapa de emprego.
- **Academia → Campanha** mostra os objetivos de **Do Zero ao Primeiro Milhão**. Clique em uma tarefa pendente para abrir a tela relacionada. Ao cumprir as metas, selecione **Concluir capítulo**. As ações realizadas antes de abrir a Academia também contam.
- **Cursos** oferece 19 aulas curtas com exercícios. **Cenários** permite testar oito decisões sem arriscar o dinheiro da loja. Para experimentar sem salvar, escolha **Academia empresarial** no menu inicial.
- **Mentoria** reúne sete especialistas. Visite uma filial para consultar seus indicadores. Em **Habilidades**, a formação, as decisões e os estudos liberam projeções em seis áreas.

Para começar no capítulo 6, importe [Academia-Ipe.json](examples/Academia-Ipe.json) em **Carregar jogo → Importar carreira**. Abra **Academia** e compare o custo dos 68 cafés em trânsito com a cotação da Serra. Volte ao jogo, escolha **Avançar → Fechar mês**, feche o relatório e retorne à Academia para conferir o custo da venda e concluir o capítulo.

## Outras partidas de exemplo

Para experimentar a fase 4, abra **Carregar jogo → Importar carreira** e selecione [Fabrica-Ipe.json](https://github.com/Muziriloooo/JOGOTOOP/raw/refs/heads/main/examples/Fabrica-Ipe.json). Abra **Fábrica** e avance até a entrega de café, a volta do veículo e a conclusão do mel. Entre em **Distribuição** para enviar outro lote.

Para experimentar a fase 3 sem jogar o primeiro mês, use **Carregar jogo → Importar carreira** e selecione [Mercado-Ipe.json](https://github.com/Muziriloooo/JOGOTOOP/raw/refs/heads/main/examples/Mercado-Ipe.json). A partida abre na Vila das Flores com uma campanha de café em curso. Visite o Centro pela tela Rede para consultar a negociação da matriz.

## Versões anteriores

- [**Baixar Business Empire 0.8.0 em HTML**](https://github.com/Muziriloooo/JOGOTOOP/raw/refs/heads/main/downloads/Business-Empire-0.8.0.html) · [Código-fonte em ZIP](https://github.com/Muziriloooo/JOGOTOOP/archive/refs/tags/v0.8.0.zip) · [Notas da versão](https://github.com/Muziriloooo/JOGOTOOP/releases/tag/v0.8.0)
- [**Baixar Business Empire 0.7.0 em HTML**](https://github.com/Muziriloooo/JOGOTOOP/raw/refs/heads/main/downloads/Business-Empire-0.7.0.html) · [Código-fonte em ZIP](https://github.com/Muziriloooo/JOGOTOOP/archive/refs/tags/v0.7.0.zip) · [Notas da versão](https://github.com/Muziriloooo/JOGOTOOP/releases/tag/v0.7.0)
- [**Baixar Business Empire 0.6.0 em HTML**](https://github.com/Muziriloooo/JOGOTOOP/raw/refs/heads/main/downloads/Business-Empire-0.6.0.html) · [Código-fonte em ZIP](https://github.com/Muziriloooo/JOGOTOOP/archive/refs/tags/v0.6.0.zip) · [Notas da versão](https://github.com/Muziriloooo/JOGOTOOP/releases/tag/v0.6.0)
- [**Baixar Business Empire 0.5.0 em HTML**](https://github.com/Muziriloooo/JOGOTOOP/raw/refs/heads/main/downloads/Business-Empire-0.5.0.html) · [Código-fonte em ZIP](https://github.com/Muziriloooo/JOGOTOOP/archive/refs/tags/v0.5.0.zip) · [Notas da versão](https://github.com/Muziriloooo/JOGOTOOP/releases/tag/v0.5.0)
- [**Baixar Business Empire 0.4.0 em HTML**](https://github.com/Muziriloooo/JOGOTOOP/raw/refs/heads/main/downloads/Business-Empire-0.4.0.html) · [Código-fonte em ZIP](https://github.com/Muziriloooo/JOGOTOOP/archive/refs/tags/v0.4.0.zip) · [Notas da versão](https://github.com/Muziriloooo/JOGOTOOP/releases/tag/v0.4.0)
- [**Baixar Business Empire 0.3.0 em HTML**](https://github.com/Muziriloooo/JOGOTOOP/raw/refs/heads/main/downloads/Business-Empire-0.3.0.html) · [Código-fonte em ZIP](https://github.com/Muziriloooo/JOGOTOOP/archive/refs/tags/v0.3.0.zip) · [Notas da versão](https://github.com/Muziriloooo/JOGOTOOP/releases/tag/v0.3.0)
- [**Baixar Business Empire 0.2.0 em HTML**](https://github.com/Muziriloooo/JOGOTOOP/raw/refs/heads/main/downloads/Business-Empire-0.2.0.html) · [Código-fonte em ZIP](https://github.com/Muziriloooo/JOGOTOOP/archive/refs/tags/v0.2.0.zip) · [Notas da versão](https://github.com/Muziriloooo/JOGOTOOP/releases/tag/v0.2.0)

## Primeira partida

1. Em **Nova carreira**, escolha uma aparência, nome, idade e formação. A semente opcional reproduz as condições iniciais.
2. Compare o aluguel e o movimento dos três bairros. Escolha um ponto, nomeie a loja e defina PEPS ou média móvel. Defina quanto guardar na carteira pessoal. O restante vira capital da empresa.
3. Em **Construção**, escolha o caixa e clique no piso. Repita com uma prateleira. Cada prateleira acomoda 300 itens.
4. Em **Estoque**, compre um mix e confira os preços do concorrente. Use **Aplicar preço** para testar sua margem. Em **Equipe**, avalie se vale a pena contratar. Você pode atender sozinho.
5. Use **Abrir loja**. Observe os clientes, o dinheiro recebido e os itens restantes. Avance uma semana e reponha os produtos em falta. O **Jornal** informa os efeitos do mês.
6. Use **Avançar → Fechar mês** para pagar as despesas automaticamente e consultar o resultado. Compare o lucro com a variação do caixa. Revise as decisões e tente completar as 40 conquistas.

## Produção e distribuição

1. Em **Fábrica**, escolha o bairro do galpão e instale uma linha compacta ou dupla. A matriz paga máquina, aluguel, insumos e transporte, mesmo quando você está visitando uma filial.
2. Em **Compras**, selecione o produto e compare a Central, com entrega imediata, e a Origem, com prazo e risco de atraso. Cada porção serve para uma unidade antes das perdas.
3. Em **Produção**, confira o custo previsto e inicie a ordem. Avance pelo próximo evento ou feche a janela e retome o relógio. As vendas continuam nas lojas abertas. Ao concluir, o lote fica no centro de distribuição (CD).
4. Em **Distribuição**, combine mercadorias em uma carga e escolha a loja. Compare o custo com o da Serra. Uma transportadora atende sem investimento inicial. Para usar frota própria, compre o utilitário em **Oficina**. Acompanhe o trajeto no mapa e a chegada em **Entregas**.
5. Em **Oficina**, acompanhe o desgaste e programe a manutenção. Uma falha interrompe o lote até o conserto. Confira no balanço os valores em insumos, produção em elaboração, estoque acabado e mercadorias em trânsito.

## Expansão empresarial

1. Feche o primeiro mês. Abra **Rede → Escolher ponto para filial** e clique em outro bairro. Transfira ao menos R$ 4.000 da unidade atual. Reserve dinheiro para pagar os custos das duas lojas.
2. Monte o novo salão. Contrate alguém em **Equipe** ou visite a loja de origem e realoque uma pessoa. Só a matriz pode funcionar sem atendente. O treinamento acompanha a pessoa.
3. Em **Rede**, envie dinheiro ou produtos da unidade atual para outra. As três lojas usam o mesmo relógio. Em **Finanças**, compare cada loja com a rede consolidada. Confira o movimento dos bairros no **Jornal**.
4. Em **Negociar**, proponha um volume de compras, desconto e forma de pagamento ao Atacado Serra. Confira a multa por unidade faltante antes de assinar. Compras na Vale e transferências não contam para a meta.
5. Em **Marketing**, escolha um produto e um canal. Compare a previsão com o retorno após sete dias. Em **Crédito**, confira os vencimentos e juros antes de escolher entre as propostas disponíveis.

## Abastecimento e recuperação

- **Estoque** compara os custos por produto. O Atacado Serra entrega na hora. A Cooperativa Vale exige pagamento e reserva de espaço agora, com chegada em dois ou três dias. O frete já está incluído.
- **Entregas** mostra as viagens, previsões e atrasos. Avance até a próxima chegada para ver o caminhão descarregar na loja. Se o mês terminar antes, examine o fechamento e retome a viagem.
- **Previsão de falta** usa a demanda observada em até sete dias de funcionamento. Começa após doze horas abertas. Reponha com antecedência ou use o atacadista local para cobrir uma falta imediata.
- **Crédito** oferece uma linha emergencial de R$ 6.000 por unidade sem empréstimo anterior se o caixa cair abaixo de R$ 2.000. Confira juros e parcelas antes de contratar. A inadimplência mantém a dívida em aberto.
- **Primeiro fechamento** liga o lucro da DRE aos ativos do balanço e à variação do caixa. Desative a assistência em Configurações se preferir analisar por conta própria.

Para transferir uma carreira da versão anterior, use **Menu → Exportar** no jogo antigo e **Carregar jogo → Importar carreira** no novo. A importação cria uma carreira separada. Guarde o arquivo antigo, pois as versões anteriores à 0.9.0 não leem os novos arquivos.

## Controles

| Ação | Controle |
|---|---|
| Andar pelas calçadas ou pelos corredores | WASD, setas ou clique no chão |
| Ver estoque ou finanças | Clique na prateleira ou no caixa |
| Ajustar a câmera | +, −, arrastar com zoom e centralizar |
| Mover um móvel | Construção → Mover móveis, origem e destino |
| Pausar ou retomar | Espaço ou botão no rodapé |
| Velocidade | 1×, 2×, 5× e 10× |
| Saltar no calendário | Avançar, até um dia, uma semana ou o encerramento do mês |
| Construir pelo teclado | C, escolha o móvel, use as setas no piso e confirme com Enter |
| Abrir Estoque, Finanças, Gestão ou Tempo | E, F, G ou T |
| Retomar em 1×, 2×, 5× ou 10× | 1, 2, 3 ou 4 |
| Consultar valores dos gráficos | Tab até a barra de datas e setas, Home ou End |
| Cancelar construção, fechar janela ou abrir menu | Esc |
| Alterar som, dicas, contraste ou animações | Configurações |
| Fazer backup | Menu → Exportar |
| Restaurar um backup | Carregar jogo → Importar carreira |

O tempo pausa em janelas de decisão e na montagem. Ao retomar uma partida, pressione o botão de reprodução. As vendas cessam se a loja fechar, mas despesas continuam vencendo quando o calendário avança.

## Jogar e desenvolver

A edição portátil reúne tudo em Business-Empire.html. Abra o arquivo em um navegador moderno que permita JavaScript local. Exporte os dados antes de mudar de computador ou limpar o navegador. Alguns navegadores restringem o armazenamento ao abrir arquivos locais. A versão servida por HTTP tem origem estável.

Para rodar a partir do projeto, instale Node.js 24 com npm. No diretório que contém package.json, execute

```sh
npm ci
npm run dev
```

Abra o endereço informado pelo Vite. Use o mesmo navegador, perfil e endereço para continuar uma carreira. Sem backend, conta ou serviços pagos. O download das dependências usa internet. As imagens, fontes e ícones do jogo são locais.

| Comando | Resultado |
|---|---|
| npm test | Testes de regras, contabilidade e simulações |
| node scripts/balance.mjs | Simula 36 carreiras de 12 meses e confere os saldos e a restauração |
| npm run build | Verificação TypeScript e compilação em dist |
| npm run preview | Servidor da compilação existente |
| npm run portable | Compila e gera dist/Business-Empire.html |
| npm run test:e2e | Gera a versão portátil e testa a interface com Playwright na porta local 4286 |

Para os testes de interface, use `npx playwright install chromium` ou informe o caminho do executável em CHROMIUM_PATH. No Linux, o teste também detecta /usr/bin/chromium. A compilação padrão usa caminhos a partir da raiz do servidor. Cada nova compilação recria dist.

## Escopo

Até três lojas brasileiras, seis filiais externas, três mercadorias, quatro atendentes possíveis, dois fornecedores de varejo, dois de insumos e um concorrente simulado. A rede tem uma fábrica com uma linha, um CD no mesmo galpão e até um utilitário. A fábrica processa uma ordem por vez. A negociação comercial se limita à Serra e há dois canais de divulgação. Cada unidade pode contratar apenas um empréstimo na carreira. A economia simplifica impostos e calendário. A falta simultânea de caixa e estoque pode inviabilizar a carreira. Se o crédito já foi usado e não houver entregas, consulte o resumo do fim da operação e salve o histórico antes de recomeçar. O jogo ainda não tem falência formal nem multijogador. O capítulo Mercado nacional usa os três bairros locais. O mercado oferece sete ativos negociáveis, um título a prazo e três empresas para compra integral. As filiais externas têm operação diária agregada e livros em reais. As taxas e tarifas servem apenas à simulação. A diretoria internacional administra uma delegação de reposição por vez. Abertura de capital e equipes executivas simultâneas ficam para etapas futuras.

Consulte [design](GAME_DESIGN.md), [arquitetura](ARCHITECTURE.md), [economia](ECONOMY_MODEL.md), [contabilidade](ACCOUNTING_MODEL.md), [balanceamento](BALANCING.md), [aprendizagem](LEARNING_MAP.md), [salvamentos](SAVE_FORMAT.md), [plano de entregas](ROADMAP.md) e [histórico](CHANGELOG.md).

## Recursos e licenças

Cenários originais de capa, cidade e loja gerados com OpenAI para o projeto. Personagens, mobiliário, veículos, marca, músicas originais e efeitos sonoros são produzidos com Canvas, SVG e Web Audio. Barlow e Manrope via Fontsource usam SIL Open Font License. Lucide inclui ícones sob ISC e MIT. React, React DOM, Scheduler e Zod usam MIT. O HTML portátil inclui os avisos de licença das bibliotecas distribuídas. As versões estão em package-lock.json.
