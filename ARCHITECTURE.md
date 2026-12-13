# Arquitetura
Aplicação local TypeScript, React e Vite. Canvas 2D para desenhar o salão e sprites sem GPU dedicada. A cidade usa arte original em camada separada. Evitamos uma segunda árvore de componentes de cena e um servidor na primeira versão.

- src/systems reúne regras por domínio. Somente o diário altera os saldos.
- src/game orquestra comandos, tempo discreto e apresentação do mundo. Nenhum relógio de parede ou aleatoriedade gráfica participa das contas.
- src/ui contém controles e janelas. Os comandos são a fronteira para uma futura sincronização.
- src/persistence guarda histórico reproduzível em IndexedDB. Testes em tests.
- A loja compra produtos acabados com entrega imediata ou programada. Também pode receber lotes do centro de distribuição da rede.

## Fluxo de dados

1. main.tsx seleciona a carreira e mantém preferências. Menu.tsx cuida da criação e recuperação. Career.tsx coordena comandos, janelas e o intervalo de tempo.
2. run em game/engine.ts valida a ação com Zod, executa as regras de domínio e guarda a ação aceita. lease integraliza e aluga, place imobiliza, move reposiciona, buy recebe um lote, order encomenda, mix valida e compra os três itens em um comando, borrow toma crédito, price muda preço, hire contrata, toggle abre ou fecha, advance processa horas. Uma rejeição não entra no histórico.
3. A cada hora, tick consulta market, competitors, employees e events. Vendas alimentam o diário, atualizam inventory e geram a lista de clientes da última hora. O encerramento mensal guarda uma cópia dos saldos. accounting calcula relatórios a partir desses dados.
4. World desenha sprites no Canvas de 720 × 480 e a interface CSS projeta os controles sobre os cenários. fixtures representa a ocupação das prateleiras. A movimentação dos clientes representa vendas agregadas por produto e hora. A animação nunca lança vendas.
5. progression e education consultam o estado. Reports e Trade mostram números reais. persistence/save.ts grava o histórico sem depender do desenho ou do intervalo do navegador.

O agendamento real usa 2 segundos por hora em 1×. Os avanços discretos e o relógio contínuo chamam o mesmo código. A execução local evita latência e permite exportação. Para sincronizar no futuro serão necessários identificação de comandos, tratamento de conflitos e autoridade de servidor. Não há backend nesta versão.

## Operações da fase 2

- logistics.ts controla a cota diária, o frete, as viagens e a cobertura de estoque. Uma entrega vence quando a hora é incrementada, depois de qualquer fechamento daquela hora e antes da próxima venda. Uma viagem na virada do mês entra no balanço anterior em trânsito e passa a estoque no início do novo mês.
- credit.ts separa o principal do empréstimo dos juros. O valor amortizado é derivado do saldo da conta. O limite vencido cresce uma vez por mês. O pagamento de principal depende do caixa que sobrou após as despesas.
- Ao restaurar a carreira, as ações reconstituem as viagens, a janela de procura, as parcelas e as conquistas. O caminhão é apenas uma indicação visual de recebimento.

## Rede de lojas na fase 3

A matriz mantém as filiais em uma lista, a seleção ativa e a sequência de comandos da carreira. Ações locais resolvem a unidade por activeStore. Ações de transferência validam o destino e o recurso antes de lançar nas duas pontas. As filiais usam a mesma política de estoque e uma semente derivada da semente original e do bairro. O comando advance executa a mesma hora em todas as lojas. Fechamentos anteriores à existência de uma filial têm saldo zero para alinhar os períodos.

- network.ts seleciona lojas, move caixa e lotes e soma contas para o consolidado. A tela de diário mantém as duas pontas dos repasses para auditoria.
- commercial.ts calcula propostas, compras com prazo, multas e procura adicional. O motor apropria mídia antes das vendas e verifica o vencimento após as vendas, antes de fechar o mês.
- credit.ts fixa o cronograma na contratação. A cobrança usa o principal ainda em aberto e a meta de saldo do período. employees.ts deriva a capacidade do local e da equipe treinada.
- O salvamento e a exportação usam sempre a matriz. Os formulários de proposta e a seleção de relatório são locais à janela. Só a assinatura de contrato altera a carreira.

## Indústria e distribuição na fase 4

- industry.ts declara os esquemas e as regras de compras, processamento, expedição e manutenção. O motor recebe comandos industriais no histórico comum e os aplica na matriz. A filial de destino mantém a carga até a chegada. O avanço processa primeiro todas as lojas e seus fechamentos, depois as chegadas e o término da ordem na nova hora. Uma viagem que cruza o fechamento ainda consta em trânsito no balanço anterior.
- inventory.takeLots mantém a sequência PEPS ou rateia a média móvel em centavos. logistics.reserved considera pedidos da Vale e do CD. A participação da Vale trata só das compras externas da loja. O CD não aumenta a cota do fornecedor nem o volume contratado.
- FactoryFloor usa Canvas para representar os estoques, a linha e a equipe. World interpola a posição dos veículos. Desligar animações preserva os mesmos resultados econômicos. A janela Fábrica pausa o calendário entre avanços explícitos.
- A primeira versão usa prestação de serviço por lote, uma doca por loja e uma máquina instalada por carreira. Cada pedido do fornecedor mais barato tem risco de atraso definido por semente e hora. A capacidade do galpão limita o estoque e os pedidos em aberto.

## Estratégia e carreira na fase 5

- `systems/curriculum.ts` define os minicursos e gera os projetos a partir da semente. `systems/cases.ts` calcula os indicadores de cada cenário a partir da decisão, sem acessar a empresa.
- `systems/academy.ts` valida atividades e etapas. A matriz registra os projetos, os cursos, as soluções e as horas de conclusão. Cada loja guarda a última entrega industrial e a primeira venda com produção própria. Experiência, ferramentas disponíveis e objetivos são derivados desses dados e da operação.
- `systems/industry.ts` fixa a cotação alternativa no despacho. A origem segue com o lote em `inventory.ts`, inclusive em transferências entre lojas. O motor identifica a primeira venda que consome esse lote antes da baixa e registra o custo apurado na própria baixa. O rastreamento permanece independente do método de avaliação.
- `systems/advisors.ts` lê o estado da unidade atual e da rede. As projeções são funções sem efeitos nos saldos. `ui/Academy.tsx` recebe os comandos na carreira e funciona sem eles na prática livre. O acesso pela cidade e pelos painéis usa a mesma janela com o relógio suspenso.

## Mercado financeiro na fase 6

- `systems/exchange.ts` define as duas carteiras da matriz, sete instrumentos, resultados trimestrais, negociação à vista, aplicação a prazo e liquidação. `quoteAt` obtém qualquer cotação da semente, do ativo e do dia. O gráfico e o motor usam a mesma função.
- `systems/holding.ts` calcula o preço pedido, valida a transação e opera os negócios. Cada controlada mantém um diário e saldos mensais. Um livro de ajustes na matriz permite reproduzir a consolidação de cada mês, mesmo depois da venda da empresa.
- `engine.ts` processa a competência da aplicação a cada 12 horas decorridas do aporte. No fim do dia, liquida a bolsa e processa os serviços antes das obrigações e do fechamento mensal. Apenas a matriz processa o mercado. A filial visitada não altera a origem dos recursos.
- `networkBalance` agrega os livros das lojas e a coluna de ajustes do período. `Reports.tsx` oferece os livros individuais, o consolidado e o histórico das empresas vendidas ou incorporadas. `Exchange.tsx` usa apenas comandos para movimentar saldos. O simulador puro de `systems/valuation.ts` compara dois fluxos e não entra no histórico.

## Internacionalização na fase 7

- `systems/international.ts` concentra cotações, propostas, contratos, operações das filiais e governança. O estado internacional pertence à matriz. Os comandos continuam usando seu caixa e estoque quando o jogador está visitando outra loja.
- `logistics.reserved` inclui a importação nas reservas da prateleira, também verificadas nas transferências e saídas do CD. A previsão considera a chegada se estiver dentro das próximas 36 horas comerciais. A importação aparece em Entregas. O mapa em `ui/International.tsx` usa o mesmo horário e os mesmos contratos.
- Antes do fechamento brasileiro, `worldClose` apropria os honorários por dia completo, apura a operação das filiais ao fim do dia e reavalia faturas no último período do mês. A cotação de fechamento corresponde à virada para o dia seguinte. Após o incremento da hora, `arrivals` recebe os embarques, liquida as faturas e verifica a delegação. Uma carga com chegada na primeira hora do mês aparece em trânsito no fechamento anterior.
- As filiais têm um livro por país e saldos indexados pelo mês absoluto da partida. `networkBalance` inclui esses livros além das lojas brasileiras e dos ajustes da holding. O diário consolidado identifica os lançamentos pela cidade. O seletor de relatórios separa as unidades brasileiras, estrangeiras e controladas.
- Os pedidos automáticos decorrem do mandato e do avanço do relógio. Não entram como comandos extras. Na recarga, o histórico reproduz a mesma decisão na mesma hora. O mapa, a seleção de mercado e as abas são transitórios.

## Gestão na fase 8

- `analysis.ts` recebe observações horárias e agrupa até 31 dias por produto e ponto brasileiro, incluindo o dia corrente. A análise só lê dias completos. A série curta de 84 horas usada pela logística permanece independente.
- `strategy.ts` valida os projetos, calcula o uso de recursos da padaria, enumera combinações viáveis e trata aquisição e renovação de assinantes. A matriz conclui os projetos e fatura assinaturas no último intervalo do ciclo, antes de fechar o mês. O consumo industrial é contabilizado ao iniciar a ordem. Não se recalcula um lote em produção.
- `history.ts` mantém fichas, preços, estoques e recordes de cada exercício separados dos livros financeiros. As ações usam o mesmo histórico validado da carreira.
- `Strategy.tsx` apresenta os seis painéis e reutiliza os comandos normais de compra, pedido e importação. Só a seleção de abas, produtos e parâmetros ainda não confirmados é local à interface.

## Refinamento na fase 9

- `systems/difficulty.ts` concentra os coeficientes econômicos. Motor, jornal, consultoria e crédito usam o mesmo nível. A semente permanece independente da dificuldade.
- `ui/audio.ts` sintetiza as duas músicas e os efeitos com Web Audio. Um único contexto criado por interação serve cinco canais de ganho. O sequenciador agenda notas no relógio de áudio e suspende a reprodução quando a página fica oculta. As ações da simulação nunca dependem da reprodução.
- `ui/Settings.tsx` valida os valores salvos e mantém preferências anteriores. `SeriesReader` expõe a data e o valor dos gráficos por meio de controles nativos. A construção permite percorrer a grade com setas. Os atalhos de gestão ficam inativos nas janelas.
- `game/World.tsx` suspende o desenho do fundo sob uma janela e interrompe a atualização contínua em modo reduzido quando não há deslocamento. O modo econômico limita a frequência de desenho do mapa e da loja, sem mudar o intervalo de avanço da carreira. Cada cenário fica embutido apenas uma vez no HTML e a cena herda o fundo do contêiner.
- `persistence/save.ts` compartilha um gerador de reprodução entre o leitor síncrono e o menu. O menu cede tempo ao navegador quando o processamento acumulado supera 12 ms em uma verificação de bloco. Leitura do JSON, validação inicial e checksum ainda são síncronos.
- Na padaria, fixadas as quantidades dos dois primeiros produtos, cada lote adicional de biscoitos tem margem positiva. O terceiro lote é limitado pelo menor valor entre procura, forno, equipe e caixa disponíveis. Essa redução preserva a ordem de desempate da enumeração completa. Reavaliar a premissa de margem positiva ao mudar as receitas.
