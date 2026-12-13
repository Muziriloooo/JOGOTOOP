# Contabilidade da loja

O livro registra cada fato em centavos inteiros seguros. Cada linha tem hora, histórico, débito, crédito e valor positivo. O débito soma e o crédito subtrai. A soma dos saldos sempre é zero. O diário bloqueia saídas de dinheiro sem saldo. A pessoa começa com R$ 20 mil e a empresa com zero. O contrato transfere o capital uma única vez.

| Fato | Débito | Crédito | Base |
|---|---|---|---|
| Integralização | Caixa | Capital | Dinheiro pessoal |
| Montagem | Móveis | Caixa | Preço integral |
| Compra local | Estoques | Caixa | Quantidade × atacado |
| Pedido Vale | Mercadorias em trânsito | Caixa | Quantidade × custo com frete |
| Recebimento Vale | Estoques | Mercadorias em trânsito | Valor registrado no pedido |
| Contratação de crédito | Caixa | Financiamentos | R$ 6.000 |
| Juros | Juros | Contas a pagar | 2% do principal em aberto |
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

- DRE mensal por diferença dos saldos. Lucro bruto = vendas − CMV. Resultado = lucro bruto − folha − aluguel − tributos − depreciação − juros. No mês aberto, despesas mensais ainda não apropriadas aparecem como estimativa.
- Balanço acumulado. Ativo = caixa + estoque + mercadorias em trânsito + móveis − depreciação acumulada. PL = capital + resultados acumulados. Ativo = contas a pagar + financiamentos + PL.
- Fluxo de caixa. Investimento = negativo das aquisições de móveis. Financiamento = aportes e variação do principal de empréstimos. Operacional = variação do caixa − investimento − financiamento.
- Balancete e diário permitem conferir os sinais e filtrar uma conta por período.

A loja pode contratar crédito uma vez, com caixa abaixo de R$ 2.000. O mês da contratação tem carência. A partir do fechamento do mês seguinte, vencem seis amortizações de R$ 1.000 e juros de 2% sobre o saldo antes de amortizar. Os juros vão para despesas e contas a pagar. As obrigações são pagas antes do principal. Amortizações atrasadas permanecem em financiamentos, e os juros continuam até a quitação. O crédito não compõe vendas. Compras e vendas são à vista. Antecipações e recebíveis existem apenas nos testes. Sem multas, rescisões, valor residual, apuração fiscal real ou regras de recuperação judicial.

## Caso de referência sem impostos

Aporte de R$ 20.000, 100 unidades a R$ 40 e 100 a R$ 50, venda de 120 por R$ 80 cada e R$ 2.000 de despesas pagas. Receita de R$ 9.600 e caixa final de R$ 18.600 pelos dois métodos.

| Método | CMV | Bruto | Líquido | Estoque | Ativo = PL | Passivo exigível |
|---|---:|---:|---:|---:|---:|---:|
| PEPS | 5.000 | 4.600 | 2.600 | 4.000 | 22.600 | 0 |
| Média móvel | 5.400 | 4.200 | 2.200 | 3.600 | 22.200 | 0 |
