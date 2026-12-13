# Balanceamento

| Local | Fluxo | Aluguel base | Margem adicional para empatar com a Vila |
|---|---:|---:|---:|
| Vila das Flores | 0,76 | R$ 900 | — |
| Centro | 1 | R$ 1.650 | R$ 750 |
| Jardim Paulista | 1,36 | R$ 2.800 | R$ 1.900 |

Administração reduz o aluguel em 10%. Os outros perfis favorecem a demanda ou o atacado. Um caixa custa R$ 1.200 e uma prateleira custa R$ 600 e comporta 300 unidades no total. Só é necessário um caixa. Ana custa R$ 1.600 e Caio R$ 1.800 por mês. O jogador atende sozinho se preferir.

A preços de referência, um café vendido a R$ 37 com custo de R$ 22 deixa R$ 13,52 após o imposto de R$ 1,48. Para pagar Ana só com café seriam necessárias 119 vendas adicionais no mês. A contratação pode ser ruim se a procura não sustentar esse ganho. A reposição semanal ajuda a evitar perdas. O avanço até o fechamento aceita o risco de ruptura no intervalo.

Ajuste bairros e produtos em src/systems/economy.ts, salários em employees.ts e eventos em events.ts. Valide mudanças com as mesmas sementes. Preserve a reprodução das partidas anteriores ao alterar um coeficiente. Verifique caixa, CMV, faltas, estoque e margem em 36 meses. As simulações cobrem continuidade e integridade. A dificuldade e o interesse de longo prazo ainda precisam de testes com jogadores.

## Prazo e risco

A cooperativa aplica desconto de 14% sobre o custo local e acrescenta R$ 1,50 por unidade. Para um custo local de R$ 22, o custo entregue é R$ 20,42. A economia de R$ 158 em 100 unidades pode desaparecer se faltarem 12 vendas com margem de R$ 13,52 cada. A cota de 450 unidades por dia e a capacidade física limitam o pedido.

Os testes com sementes 42 e 912 começam com 100 itens de cada tipo no Centro, uma prateleira, Ana e o perfil de Administração. A cada quatro dias, a estratégia repõe até 100 unidades de cada produto pelo mesmo fornecedor. Nos dois cenários de 12 meses, as duas estratégias deram lucro, a cooperativa sofreu atrasos e seu CMV total ficou abaixo do local. O resultado depende dos preços, do ponto e da disponibilidade. Não estabelece um vencedor universal.

## Recuperação

O banco externo empresta uma única vez por carreira. Em dia, são seis pagamentos de R$ 1.120, R$ 1.100, R$ 1.080, R$ 1.060, R$ 1.040 e R$ 1.020. O custo total é R$ 420. O objetivo é preservar o incentivo a manter reservas. Não há garantia de recuperação de um negócio com custos maiores que a margem.

## Expansão

A filial começa sem móveis ou equipe. Com R$ 4.000, caixa e prateleira consomem R$ 1.800 e sobram R$ 2.200. Contrate antes de abastecer para cumprir a exigência de um salário em caixa ou transfira uma pessoa. Reservar mais capital permite montar um estoque maior e cobrir o aluguel integral.

Os testes exercitam os três bairros, os dois métodos de estoque, a cobrança integral das parcelas, as multas e a veiculação com portas fechadas. A contratação de uma única linha por unidade limita o endividamento bancário. O alcance e as taxas dos canais são parâmetros de jogo. A diversão e a dificuldade da expansão ainda precisam de avaliação com jogadores.

## Produção e distribuição

O custo por unidade no painel de produção contempla a perda normal e o uso da máquina. A comparação de distribuição considera os lotes selecionados, a viagem e a depreciação do utilitário. Para decidir se compensa instalar a linha, compare também a economia mensal com o aluguel do galpão, as revisões e o dinheiro imobilizado.

A partida Fábrica Ipê combina duas lojas, um lote de café pronto, uma carga parcial e uma ordem de mel em elaboração. A bateria de testes verifica compras com atraso, lotes que atravessam o fechamento, PEPS em cargas com duas ordens, média móvel, revisão durante a produção, interrupção por desgaste, reserva concorrente da Vale e do CD, rota de volta e venda na loja. O equilíbrio de longo prazo entre rotas e modelos de máquina continua sujeito a testes com jogadores.

## Primeiro milhão

A trajetória completa soma R$ 10.040 de economias e permite abrir com R$ 30.040. A abertura direta continua com R$ 20.000. A partida Academia-Ipe.json usa a segunda opção, semente 42, duas lojas, cinco capítulos concluídos e 1.050 XP.

O teste em tests/academy.test.ts abre a terceira unidade com R$ 12.500 quando a matriz supera R$ 23.000. A cada 84 horas comerciais, repõe até 140 unidades por produto com meta de 165 itens, descontando a carga industrial e reservando R$ 500 para outras despesas em cada unidade. Na versão 0.5.0, o patrimônio alcançou R$ 1.004.167,51 após 48 meses fechados. A partida foi recarregada com os oito capítulos concluídos. O resultado demonstra que há um caminho possível com essa semente. A duração típica e o efeito da poupança na dificuldade ainda dependem de partidas de outros jogadores.

## Mercado financeiro e controle

Na partida Grupo-Ipe.json, a semente 42 começa com R$ 2.000 pessoais e R$ 18.000 de capital. O registro e a auditoria consomem R$ 600. O grupo compra a Bento por R$ 7.506,44. No primeiro fechamento a controlada soma R$ 809,49 de lucro. A carteira da matriz tem R$ 54,65 de desvalorização e recebe R$ 2,40 de proventos. A aplicação de R$ 1.000 vence e a matriz aplica outros R$ 500 no início de fevereiro. O patrimônio do grupo chega a R$ 22.060,79.

Apropriar o lucro da controlada e depois transferir R$ 100 de dividendos mantém o patrimônio do grupo. Incorporar custa R$ 288. A venda em fevereiro, quando a estimativa de lucro é negativa, elimina o ágio e gera perda de R$ 3.406,44. O preço de saída pode mudar no próximo mês.

Os testes acompanham as sete posições em três sementes, a recusa de compras além da liquidez, o resgate parcial da carteira de bolsa, o vencimento entre meses, a venda, a incorporação e três anos de consolidação com duas controladas e uma filial. A avaliação de dificuldade com jogadores e o ajuste dos parâmetros de longo prazo permanecem em aberto.

## Ipê Global

A partida Ipe-Global.json continua Grupo-Ipe.json, com semente 42. A empresa abre uma filial em Buenos Aires, paga o registro do conselho e contrata Ana Braga. O comitê aprova R$ 600 para o envio de café. A primeira remessa automática transporta 30 unidades e consome R$ 106,20. A matriz ainda tem 43 cafés. Outra remessa de 30 violaria a reserva mínima de 35 sem reposição.

O arquivo começa em 2 de fevereiro de 2026 às 8h, com três cargas em trânsito. Em 4 de fevereiro entram 60 unidades de mel por R$ 807,38 de custo histórico. A variação da fatura gera perda cambial de R$ 0,53. Em 5 de fevereiro chegam os cafés à filial. Em 7 de fevereiro o comprador de Miami paga R$ 1.432,90 pelos 25 azeites. O grupo tem R$ 24.618,47 em ativos e a filial vendeu dez unidades.

Os testes cobrem as seis rotas, o euro comum, pagamento com insuficiência de caixa, reservas concorrentes, PEPS e média móvel, virada de mês, encerramento do mandato, transferência entre unidades e 36 meses de consolidação. As taxas são parâmetros para experimentar escolhas com custos e riscos diferentes. A dificuldade das estratégias de expansão ainda depende de testes com jogadores.
