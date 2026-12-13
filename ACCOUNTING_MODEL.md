# Contabilidade da loja

O livro registra cada fato em centavos inteiros seguros. Cada linha tem hora, histórico, débito, crédito e valor positivo. O débito soma e o crédito subtrai. A soma dos saldos sempre é zero. O diário bloqueia saídas de dinheiro sem saldo. A pessoa começa com R$ 20 mil e a empresa com zero. O contrato transfere o capital uma única vez.

| Fato | Débito | Crédito | Base |
|---|---|---|---|
| Integralização | Caixa | Capital | Dinheiro pessoal |
| Montagem | Móveis | Caixa | Preço integral |
| Compra local | Estoques | Caixa | Quantidade × atacado |
| Pedido Vale | Mercadorias em trânsito | Caixa | Quantidade × custo com frete |
| Recebimento Vale | Estoques | Mercadorias em trânsito | Valor registrado no pedido |
| Contratação de crédito | Caixa | Financiamentos | R$ 6.000 ou R$ 10.000 |
| Juros | Juros | Contas a pagar | Taxa do plano × saldo em aberto |
| Amortização | Financiamentos | Caixa | Principal vencido até o limite disponível |
| Venda | Caixa | Vendas | Quantidade × preço |
| Baixa | CMV | Estoques | Política escolhida no contrato |
| Fechamento | Aluguel, salários ou impostos | Contas a pagar | Um lançamento por rubrica |
| Uso de móveis | Depreciação | Depreciação acumulada | 1/24 do custo durante 24 meses |
| Liquidação | Contas a pagar | Caixa | Menor entre saldo e dívida |

## Estoques

O estoque físico sai por ordem de entrada. PEPS usa o custo original de cada lote consumido. Na média móvel, o CMV é o valor total antes da saída multiplicado pela fração vendida e arredondado ao centavo. Os centavos residuais ficam nas primeiras unidades remanescentes. O preço de compra original continua disponível. A política vale por toda a carreira. O frete de R$ 1,50 por unidade da cooperativa integra o custo. A baixa física só pode acontecer após o recebimento.

## Fechamento e demonstrações

Na última hora comercial do mês, reconhecer aluguel integral, salários integrais, imposto de 4% da receita mensal e depreciação. Liquidar obrigações até o limite do caixa. Em falta de dinheiro, o passivo continua aberto e novas vendas ajudam a pagá-lo. Guardar os saldos acumulados após a liquidação. O índice da hora avança uma vez, inclusive em saltos de calendário.

- DRE mensal por diferença dos saldos. Lucro bruto = vendas − CMV. Resultado = lucro bruto − folha − aluguel − tributos − depreciação − juros − marketing − treinamento − multas − manutenção − distribuição. No mês aberto, despesas mensais ainda não apropriadas aparecem como estimativa.
- Balanço acumulado. Ativo = caixa + estoque + mercadorias em trânsito + móveis + equipamentos + insumos em trânsito + matéria-prima + produção em elaboração + produtos acabados − depreciação acumulada + mídia antecipada + recebíveis. PL = capital + resultados acumulados + repasses líquidos recebidos. Ativo = contas a pagar + fornecedores + financiamentos + PL.
- Fluxo de caixa. Investimento = negativo das aquisições de móveis e equipamentos. Financiamento = aportes e variação do principal de empréstimos. Operacional = variação do caixa − investimento − financiamento − repasses líquidos de caixa.
- Balancete e diário permitem conferir os sinais e filtrar uma conta por período.

Cada unidade pode contratar uma linha uma única vez. A emergencial exige caixa abaixo de R$ 2.000. O mês da contratação tem carência. A partir do fechamento do mês seguinte, a linha emergencial vence em seis amortizações de R$ 1.000 e juros de 2% sobre o saldo antes de amortizar. Os juros vão para despesas e contas a pagar. As obrigações são pagas antes do principal. Amortizações atrasadas permanecem em financiamentos, e os juros continuam até a quitação. O crédito não compõe vendas. As linhas de expansão exigem lucro no mês anterior, PL de ao menos R$ 10 mil, caixa a partir de R$ 2 mil e passivo zero. O Paulista empresta R$ 10 mil em dez parcelas SAC a 1,6% a.m. O Aurora oferece o mesmo valor em doze parcelas Price a 1,9% a.m. A prestação Price é P × i / (1 − (1 + i)⁻ⁿ), com principal P, taxa mensal i e n parcelas. Ajustar os centavos no último vencimento. Todas as linhas têm carência no mês da contratação.

## Operações da rede

- A origem debita repasses e credita caixa ou estoque. O destino lança o inverso pelo mesmo valor. Os saldos internos se anulam na soma das unidades. O capital integralizado permanece na matriz. O repasse de mercadorias preserva o valor pelo PEPS ou pela média móvel.
- Compra da Serra a prazo debita estoque pelo preço líquido. Credita fornecedores até R$ 3.500 por contrato e caixa pelo excedente. No vencimento, debita fornecedores e credita contas a pagar. Se faltar volume, debita multa e credita contas a pagar. A liquidação segue a ordem normal.
- A contratação da campanha debita despesas antecipadas e credita caixa. Cada hora debita marketing e credita o adiantamento. O treinamento debita despesa e credita caixa na hora. Cada salário é reconhecido uma só vez pela unidade empregadora no fechamento.

## Caso de referência sem impostos

Aporte de R$ 20.000, 100 unidades a R$ 40 e 100 a R$ 50, venda de 120 por R$ 80 cada e R$ 2.000 de despesas pagas. Receita de R$ 9.600 e caixa final de R$ 18.600 pelos dois métodos.

| Método | CMV | Bruto | Líquido | Estoque | Ativo = PL | Passivo exigível |
|---|---:|---:|---:|---:|---:|---:|
| PEPS | 5.000 | 4.600 | 2.600 | 4.000 | 22.600 | 0 |
| Média móvel | 5.400 | 4.200 | 2.200 | 3.600 | 22.200 | 0 |

## Custo industrial na fase 4

| Fato | Débito | Crédito |
|---|---|---|
| Instalação da máquina ou compra de utilitário | Máquinas e veículos | Caixa da matriz |
| Compra à vista de porções | Insumos em trânsito ou matéria-prima | Caixa |
| Chegada de porções | Matéria-prima | Insumos em trânsito |
| Abertura da ordem | Produção em elaboração | Matéria-prima, caixa para serviços, energia e embalagem, depreciação acumulada pelo uso da máquina |
| Conclusão | Produtos acabados no CD | Produção em elaboração |
| Despacho à matriz | Mercadorias em trânsito | Produtos acabados no CD |
| Despacho à filial | Repasses de mercadorias na matriz e trânsito na filial | Acabados na matriz e repasses na filial |
| Entrega | Estoques da loja | Mercadorias em trânsito |
| Venda | CMV | Estoques da loja |

O valor total da ordem inclui os custos das perdas normais e do retrabalho. Dividir esse valor pela produção aprovada e atribuir os centavos residuais às primeiras unidades. Com PEPS, cada remessa preserva o custo de cada sublote. A ordem reserva a utilização da máquina e paga os serviços ao iniciar. A depreciação por uso é limitada ao custo de aquisição. O utilitário deprecia R$ 0,08 por km de ida e volta. As estantes extras depreciam em 24 meses.

No balanço, acrescentar ao ativo os equipamentos, insumos em trânsito, matéria-prima, produtos em elaboração e acabados. O investimento inclui máquinas e veículos. A DRE deduz distribuição e manutenção. O aluguel do galpão, a depreciação do veículo, as revisões e o frete de saída são despesas do período na matriz. A mão de obra industrial é contratada por ordem, separada da folha das lojas.

## Carreira e análise da venda

Antes da abertura, o jogador guarda 20% de cada remuneração. A empresa recebe o saldo pessoal no ato da integralização. Por exemplo, o primeiro projeto paga R$ 1.000 e aumenta o aporte de R$ 20.000 para R$ 20.200. A abertura debita Caixa e credita Capital em R$ 20.200. O resultado continua zerado. Cursos, casos e pontos de experiência ficam fora do diário.

A mentoria compara o custo da carga mais a distribuição com a cotação da Serra no destino no momento do despacho. Essa diferença serve apenas para análise. Na venda, o CMV mostrado corresponde ao total do produto vendido naquela hora, inclusive se houver unidades de várias origens. O PEPS e a média móvel conservam a sequência física e podem gerar custos distintos.

A meta de R$ 1 milhão considera ativos menos passivos da rede. Tomar crédito aumenta o caixa e a dívida pelo mesmo valor. Repasses internos se anulam na consolidação.

## Mercado, titular e grupo

Na v6 o capital inicial corresponde ao dinheiro pessoal menos a reserva escolhida. A carteira pessoal não integra o balanço empresarial. O limite de distribuição ao titular usa o menor resultado acumulado entre o último fechamento e a posição atual, descontando valorização líquida positiva da carteira e retiradas já feitas. Também exige saldo livre após os compromissos estimados da matriz.

| Fato | Débito | Crédito |
|---|---|---|
| Aplicação a prazo | Aplicações | Caixa |
| Apropriação diária | Juros a receber | Rendimentos |
| Resgate | Caixa | Aplicações e juros a receber |
| Compra de títulos | Títulos e valores mobiliários | Caixa |
| Valorização diária | Títulos e valores mobiliários | Variação de mercado |
| Proventos externos | Caixa | Rendimentos |
| Corretagem, deságio, auditoria, registro e incorporação | Taxas e reorganização | Caixa |
| Aquisição ou aporte | Participações | Caixa |
| Lucro de controlada | Participações | Equivalência patrimonial |
| Dividendo recebido da controlada | Caixa | Participações |
| Distribuição ao titular | Dividendos distribuídos | Caixa |

Na desvalorização e no prejuízo da controlada, invertem-se os respectivos lançamentos. O custo gerencial da carteira inclui a corretagem. Na contabilidade, a taxa é despesa imediata. A venda em bolsa ocorre pelo valor atualizado da posição. A diferença entre o custo original e o preço já passou pela DRE nas variações diárias.

Na consolidação, elimina-se a participação contra caixa, ativos operacionais, dívida assumida e ágio. O ágio é o preço pago menos o patrimônio adquirido. A coluna de ajustes inclui os serviços e custos da controlada e estorna a equivalência. O aporte ou dividendo interno altera a distribuição de caixa e mantém os saldos consolidados. A venda reconhece o preço recebido menos o valor contábil da participação. A incorporação substitui a participação pelos ativos e passivos transferidos. O histórico anterior de serviços continua no grupo.

A DFC classifica movimentações de principal e compras e vendas de empresas em investimento, pelo caixa líquido adquirido ou alienado. Exclui marcação a mercado, equivalência e ganho ou perda de alienação da variação dos saldos investidos. Juros recebidos, proventos externos e taxas são operacionais. Distribuições ao titular são saídas de financiamento. No livro da controlada, a dívida de abertura financia parte dos ativos adquiridos.

## Câmbio, importação e exportação

O real é a moeda funcional. Os centavos da fatura estrangeira são convertidos pela cotação do dia. A trava contratual fixa o valor em reais na origem. Sua tarifa é despesa imediata. É uma simplificação didática sem contabilização separada de derivativos.

| Evento | Débito | Crédito |
|---|---|---|
| Fatura de importação | Mercadorias em trânsito | Fornecedores externos |
| Frete, seguro e tarifa de entrada | Mercadorias em trânsito | Caixa |
| Alta da moeda na importação | Variação cambial | Fornecedores externos |
| Recebimento do lote | Estoques | Mercadorias em trânsito |
| Conversão da dívida vencida | Fornecedores externos | Contas a pagar |
| Liquidação até o caixa disponível | Contas a pagar | Caixa |
| Venda ao embarcar | Clientes | Vendas |
| Baixa ao exportar | CMV | Estoques |
| Frete e seguro de saída | Distribuição | Caixa |
| Alta da moeda na exportação | Clientes | Variação cambial |
| Recebimento da venda | Caixa | Clientes |

Na queda da moeda, invertem-se os lançamentos de variação. A reavaliação no fechamento e na chegada reconhece somente a diferença desde a última avaliação. A variação entra no resultado sem reescrever o custo do estoque. O custo histórico do lote é rateado em centavos entre as unidades. A dívida que restar continua em reais. A exportação está sujeita ao mesmo imposto didático de 4% do varejo, reconhecido no fechamento.

A filial externa recebe dinheiro e produtos pelo valor de origem. As contrapartidas internas de estoque e caixa se anulam no consolidado. A matriz paga a instalação e o transporte. A filial baixa o estoque pelo método da rede, registra as vendas já convertidas em reais, reconhece a diária de operação e paga as obrigações até o limite do caixa. O saldo local fica em reais. O fluxo de caixa trata a atividade comercial como operacional e separa os repasses de caixa por unidade.

A constituição do conselho é despesa de registro. A remuneração de 30 dias da diretoria sai antecipadamente do caixa e entra em despesas antecipadas. Cada dia completo transfere a diferença acumulada para salários, sem perder centavos.

## Serviços e projetos da matriz

A equipe de projeto é contratada por etapa. O custo, incluindo reforço ou retrabalho, entra em custos dos serviços na aprovação. A multa por atraso é determinada e paga ao contratar a etapa final. Os pagamentos reduzem o caixa da matriz. A simulação trata aluguel do forno, desenvolvimento e ajustes de processo como serviços consumidos, sem capitalizar software ou equipamentos adicionais.

Na padaria, o caixa paga o custo das encomendas e recebe a receita de serviços do turno. As assinaturas geram receita de serviços e despesa de hospedagem a cada 360 horas. O lançamento ocorre no fim do ciclo, antes dos cancelamentos. O modelo simplifica a competência para ciclos completos. Não provisiona frações de assinatura no fechamento. Publicidade é despesa de marketing na campanha. O tributo do varejo incide sobre vendas de mercadorias. O modelo não acrescenta tributação de serviços.

A fábrica leva a energia efetiva para a produção em elaboração. As porções úteis recebem o custo total da ordem. Economia estimada, emissões, indicadores de assinatura e fichas dos exercícios não geram lançamentos adicionais.

## Aportes posteriores

O comando `contribute` transfere centavos disponíveis da carteira pessoal para a matriz. O lançamento debita caixa e credita capital social. O fluxo de financiamento e o patrimônio líquido sobem pelo valor transferido. A soma do patrimônio da rede e do dinheiro pessoal permanece constante. Uma filial recebe recursos por repasse da rede.

O aporte não gera receita, juros ou limite adicional de empréstimos. A simulação de saldo livre subtrai do caixa a estimativa de obrigações usada pela mentoria. Valores projetados não são lançamentos. Cada nível altera as condições econômicas e preserva o método das partidas dobradas.
