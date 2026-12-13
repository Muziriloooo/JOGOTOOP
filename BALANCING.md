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

## Roteiro reproduzível da fase 8

Ipe-Estrategia.json parte de Ipe-Global.json e conclui seis etapas normais em 48 horas. Em 6 de fevereiro de 2026, a matriz tem R$ 1.889,04 após os anúncios e o início do projeto energético. O primeiro marco exige 12 h e R$ 245 com retrabalho. Reforçar as duas etapas seguintes custa R$ 500 e consome mais 9 h.

Na padaria, há pedidos para 8 lotes de pães, 6 de tortas e 4 de biscoitos. Produzir dois de cada rende R$ 100 de margem. Quatro de cada esgotam os 24 blocos de cada recurso e rendem R$ 200. Com eficiência ativa, dois de cada poupam R$ 6 em energia.

O primeiro ciclo de Agenda na Nuvem gera R$ 493 de receita e R$ 102 de hospedagem. Descontados R$ 180 da campanha, sobram R$ 211 antes do desenvolvimento. Duas contas cancelam. Sem nova captação, a receita mensal prevista cai para R$ 435.

### Ensaio de doze ciclos

Uma verificação adicional percorreu as sementes 0 a 29, alternando PEPS e média móvel, na Vila das Flores com o varejo fechado. Cada carreira concluiu os quatro projetos, usou reforço em uma etapa de cada projeto e rodou 12 ciclos de assinatura. Os planos se alternaram entre os três preços, com anúncios a cada dois ciclos. A padaria executou a combinação ótima diariamente. Foram 10.800 turnos. Os saldos de caixa ao fim ficaram entre R$ 96.451,50 e R$ 102.352,25. A equação patrimonial e o fluxo de caixa fecharam em cada ciclo. O estado de cada carreira foi idêntico após exportar e importar. O resultado reflete decisões ótimas repetidas. O equilíbrio com jogadores iniciantes permanece para a fase 9.

## Fase 9 • Liquidez e dificuldade

Ipe-Realista.json abre na manhã de 2 de janeiro de 2026. Há R$ 1.873,20 em caixa e R$ 3.600 na reserva pessoal. Sem contar vendas futuras faltam R$ 1.902,48 para os compromissos estimados. O aporte de R$ 2.000 deixa R$ 97,52 de folga e R$ 1.600 pessoais. A alternativa emergencial aumenta a dívida e exige juros. Cada decisão pode ser testada importando o exemplo em uma nova carreira.

O comando `node scripts/balance.mjs` compara 36 carreiras de 12 meses na Vila das Flores com formação em Logística e as sementes 1, 42 e 1234. A loja começa com Ana, 55 unidades por produto e reposição a cada cinco dias. Serra repõe imediatamente. Vale usa a cooperativa e desconta o estoque em trânsito. SaaS combina a Serra com desenvolvimento acelerado e anúncios mensais do plano de R$ 29. O script compara o estado restaurado e verifica a equação patrimonial e o fluxo de caixa em todos os fechamentos.

| Nível | Lucro anual com Serra | Com Vale | Com Serra e SaaS |
|---|---:|---:|---:|
| Iniciante | R$ 62.258,89 | R$ 72.387,81 | R$ 77.024,67 |
| Normal | R$ 53.258,97 | R$ 62.386,61 | R$ 68.024,14 |
| Realista | R$ 42.061,39 | R$ 50.301,81 | R$ 56.823,31 |
| Especialista | R$ 32.945,47 | R$ 40.259,64 | R$ 47.705,59 |

A tabela usa a semente 42. As 36 carreiras fecharam o ano com lucro. A combinação com SaaS venceu em todas as sementes deste ensaio, que inclui capital para concluir o projeto e manter anúncios. O teste não cobre todas as localizações, decisões de preço ou restrições de liquidez. A vantagem do SaaS merece acompanhamento com jogadores.
