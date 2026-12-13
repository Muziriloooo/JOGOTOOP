# Economia da primeira loja

Calendário didático com 12 horas comerciais por dia (8h até antes das 20h), 30 dias por mês e início em janeiro de 2026. Cada hora executa o mesmo algoritmo, inclusive em avanço rápido. O gerador de src/systems/economy.ts combina semente, índice temporal e canal por meio de operações inteiras de 32 bits. Cada U abaixo pertence ao intervalo [0, 1).

## Preços e concorrência

- Custo unitário = arredondar(custo base × fator mensal de custos × (0,95 + 0,10 U do dia/produto) × perfil). Logística aplica 0,96. Atacado Serra vende sem limite externo, sujeito a caixa e espaço.
- A cada manhã o Mercado Sol considera a referência de varejo B e o preço P da loja. Rival = arredondar(máximo entre 1,12 × custo e (B + 0,24 × (P − B)) × promoção × (0,96 + 0,08 U)). A promoção é 0,90 na terceira semana de cada ciclo de quatro semanas e 1 nas demais. Até a primeira abertura do dia, o painel mostra a última referência conhecida.
- O mês usa o par de multiplicadores de demanda e custos de src/systems/events.ts. O ciclo anual se repete. O jornal anuncia a mudança e o efeito.

## Famílias e vendas

A procura é externa. Para cada produto, em cada hora aberta, calcular

```
ritmo = 1,52 às 12h, 13h, 17h e 18h, ou 0,86 nas demais
potencial = 0,43 × fluxo do bairro × ritmo × evento × (0,78 + reputação / 200) × perfil
fator de preço = limitar(1 + 2,8 × (1 − preço / rival), 0, 1,8)
procura = piso(U + potencial × fator de preço)
venda = mínimo(procura, saldo físico, capacidade restante da hora)
```

O perfil Vendas multiplica o potencial por 1,08. O primeiro produto atendido gira a cada hora. A capacidade inicial é uma unidade por hora. Ana acrescenta duas e Caio três. A procura positiva atendida por inteiro aumenta a reputação em 0,12. Uma falta reduz 0,19. Limites de 0 a 100, início em 50. A diferença entre procura e venda é perdida.

Clientes pagam a empresa. Atacadista, fornecedor de móveis, locador, funcionários e governo recebem as saídas correspondentes. O Banco Horizonte é a fonte externa do capital de giro e recebe juros e principal. Renda das famílias, caixa do rival, concorrência entre bairros e inflação geral ficam fora desta versão. A simulação ensina relações de causa e efeito em um mercado aberto simplificado.

## Compras com prazo de entrega

Custo Vale em centavos por unidade = arredondar(0,86 × preço Serra antes do desconto contratual) + 150 de frete. Cota de 450 unidades por dia comercial, somando os três produtos. Cada pedido reserva espaço e fixa seu custo até a chegada. A participação da cooperativa usa unidades encomendadas divididas pelo total de unidades adquiridas, incluindo as em trânsito.

Pedidos da mesma hora compartilham uma viagem. A chegada prevista ocorre após 24 horas comerciais. Se U(semente, hora do pedido, canal 71) for menor que 0,20 no vencimento, o lote inteiro atrasa mais 12 horas. O teste ocorre uma única vez por viagem. Atrasos afetam a disponibilidade e podem causar perda de vendas.

A janela de demanda contém as últimas 84 horas de loja aberta e começa a fornecer estimativas após 12 observações. Procura diária = 12 × média horária dos pedidos de clientes, incluindo faltas. Cobertura = estoque físico / procura diária. A projeção subtrai a média a cada hora pelas próximas 36 horas e soma as chegadas previstas no fim de cada hora. O maior déficit, arredondado para cima, é a reposição imediata sugerida. A previsão pressupõe preços e procura estáveis. Mudanças sazonais, capacidade de atendimento e atrasos futuros podem alterar as vendas.

## Expansão e eventos

Cada bairro aceita uma unidade. A partir da primeira expansão, cada unidade recebe um modificador local mensal pelo sorteio da semente do bairro. Festival gastronômico multiplica a procura por 1,22, reforma da estação por 0,81, feira de produtores por 1,12 e comércio estável por 1. A sazonalidade geral continua valendo. O titular atende na matriz. Cada loja comporta dois dos quatro candidatos. Treinar custa R$ 450 e acrescenta uma unidade por hora, uma única vez por pessoa.

O teto de desconto da Serra em pontos percentuais é o menor entre 12 e a soma de 2, parte inteira do volume dividido por 75, parte inteira da reputação dividida por 30 e até dois contratos cumpridos. Subtrair dois pontos antes de aplicar o teto se o pagamento for a prazo. A Serra aceita até o teto, contrapropõe até quatro pontos acima e recusa além disso. Só as compras locais realizadas durante 360 horas contam. Cada unidade faltante custa R$ 2.

| Canal | Custo em 7 dias | Alcance | Taxa base | Ajustes na Vila, Centro e Jardim |
|---|---:|---:|---:|---|
| Panfletos | R$ 168 | 700 | 3,4% | 1,35 / 1 / 0,80 |
| Redes sociais | R$ 336 | 2.100 | 2,1% | 0,85 / 1,20 / 1,25 |

A procura extra por hora aberta é o alcance × taxa × ajuste do bairro × evento local × resposta ao preço, dividido por 84, com arredondamento probabilístico reproduzível. A resposta é 1 + 2 × (1 − preço / rival), limitada entre zero e 1,5. As vendas atribuídas são as unidades atendidas além da procura habitual daquele produto. O retorno subtrai o CMV proporcional, a mídia consumida e imposto estimado de 4%. Não se identificam clientes únicos nem possíveis vendas perdidas em outros produtos por falta de capacidade.

## Produção industrial

Os custos são parâmetros de jogo, expressos em centavos. A matéria-prima acompanha o preço diário de atacado sem contrato na matriz. A Central cobra 53% desse preço e entrega na hora. A Origem cobra 42% mais 65 centavos de frete por porção, entrega em 24 horas comerciais e tem 28% de chance de atrasar 12 horas. Cada pedido tem de uma a 500 porções. O galpão reserva até 600 porções de insumos e mais 600 unidades acabadas. R$ 1.200 em novas estantes dobram ambas as capacidades.

| Produto | Porção | Processo | Equipe | Energia | Embalagem | Unidades por hora na compacta |
|---|---|---|---:|---:|---:|---:|
| Café | 300 g de café verde | Torra e moagem | 170 | 76 | 85 | 8 |
| Mel | 350 g de mel bruto | Filtragem | 115 | 34 | 108 | 12 |
| Azeite | 500 ml a granel | Decantação | 155 | 61 | 159 | 10 |

A linha compacta custa R$ 3.000 e deprecia R$ 0,30 por porção iniciada. A dupla custa R$ 5.400, deprecia R$ 0,27 e duplica o ritmo. Para cada ordem de 10 a 200 porções, a duração é de duas horas de preparação e embalagem mais a divisão do volume com retrabalho pela taxa horária, arredondada para cima. O trabalho adicional consome tempo, mão de obra e energia. As perdas são 2% arredondados para baixo. Com desgaste inicial a partir de 75%, as perdas sobem para 6% e há 12% de retrabalho, arredondado para cima.

O desgaste avança com as porções processadas e retrabalhadas. A compacta para com 600 e a dupla com 900. A preventiva da máquina custa R$ 160 e leva 6 horas. O utilitário requer revisão a partir de 480 km e a preventiva custa R$ 110. A manutenção corretiva de qualquer dos equipamentos custa três vezes o valor e dura 24 horas. Uma revisão adicional não renova o valor contábil.

## Distribuição

O aluguel mensal do galpão é R$ 360 na Vila, R$ 480 no Centro e R$ 630 no Jardim. A viagem tem 6 km dentro do bairro, 18 entre Vila e Centro, 16 entre Centro e Jardim ou 36 entre Vila e Jardim. Acima de 20 km há um pedágio de R$ 9,50. A duração é a distância dividida por 8, arredondada para cima, mais uma hora de operação própria ou quatro horas com terceiros. A probabilidade de três horas adicionais por trânsito é distância / 200.

A transportadora aceita 300 itens e cobra R$ 39 mais R$ 1,20 por km de ida, R$ 0,45 por unidade e pedágio. O utilitário custa R$ 2.400 e leva até 120 unidades. Combustível de R$ 0,67 e depreciação de R$ 0,08 por km percorrido incluem a volta. O veículo volta vazio e fica indisponível até retornar. O prazo e o limite da doca afetam só remessas da fábrica. Repasses diretos entre lojas conservam as regras da fase 3.

## Trabalho e experiência

Os 12 projetos precedem o relógio da empresa. A remuneração por projeto varia de R$ 1.000 a R$ 10.000. O modelo reserva 80% para o custo de vida e soma 20% ao dinheiro pessoal. Cada cargo paga uma vez. O emprego termina na abertura da empresa.

A formação inicial, cada projeto entregue, curso concluído, caso registrado e marco prático de habilidade valem 50 XP cada. Os capítulos somam 100 XP por conclusão. A cada 300 XP, o título avança de Aprendiz até Executivo, alcançado com 1.500 XP. Cada área libera um indicador com o primeiro ponto e um segundo com dois pontos. Os estudos preservam os preços, a demanda e os custos da operação.

Os mentores usam regras locais. A previsão de compromissos reúne aluguéis, folha, contas pendentes, fornecedores, parcelas, juros aplicáveis e 4% da receita do mês. É uma estimativa conservadora que inclui obrigações com fornecedores mesmo antes do vencimento. As simulações de desconto, margem, reposição e treinamento dependem das hipóteses exibidas em cada ferramenta.

## Business Exchange

O ciclo tem 30 dias por mês e 90 dias por trimestre. O Aurora 30 fixa na contratação uma taxa mensal de 0,70% a 1,10%, conforme semente e mês. Juros acumulados em centavos = arredondar(principal × taxa × dias completos / 30). O resgate antecipado desconta 1% do principal, arredondado para cima. Cada carteira admite uma aplicação por vez.

O preço diário parte da base do emissor, ajustada pela volatilidade do ativo, movimentos de ordens em janelas de 1, 5 e 15 dias e pelos eventos da cidade. Nas três ações entra também o efeito da margem trimestral. Perda de contrato, estabilidade e conquista de clientes geram margens de −6,5%, 9,5% e 19%. Distribui-se 40% do lucro trimestral positivo por ação, em centavos inteiros. PATI11 paga R$ 0,48 e TES30 paga R$ 0,65 por unidade ao mês. ETF e fundo multimercado acumulam o resultado no preço. O componente de cupom da cotação reinicia no começo de cada ciclo.

O limite diário corresponde ao menor volume entre compradores e vendedores simulados. As duas carteiras compartilham a liquidez. Cada ordem a mercado executa por inteiro à cotação vigente e paga 0,2% de corretagem arredondada para cima. A carteira limita vendas à quantidade detida. O jogador consome volume disponível sem alterar o preço instantâneo. O histórico anterior à abertura também é simulado.

## Grupos empresariais

A auditoria estima vendas com base em demanda, semente e mês. Os custos estimados combinam 60% fixos e 40% proporcionais às vendas, sofrem o choque mensal de custos e incluem 1% da dívida. Preço pedido = patrimônio + lucro mensal positivo × múltiplo. Múltiplo = 3 + reputação / 25 + participação de mercado em pontos percentuais / 10 − 4 × dívida / ativos. A negociação nunca aceita menos que o patrimônio líquido.

A receita diária oscila entre 74% e 126% da média projetada. O custo diário é a estimativa mensal dividida por 30. O negócio suspende o serviço do dia se faltar dinheiro para cobrir o déficit. A atividade resume os fluxos em dinheiro, com dívida constante e despesas agregadas. O modelo não calcula impostos adicionais, amortização da dívida adquirida ou depreciação desses ativos.

A incorporação custa 6% dos ativos operacionais e economiza de 4% a 6% dos custos do negócio. O comprador externo oferece o patrimônio corrente da controlada mais 80% do prêmio do mês. Uma liquidação judicial por trimestre permite comprar de 30 a 80 unidades de um único produto a 75% da cotação local, com espaço reservado na matriz.

## Comércio exterior e mercados simulados

Os parâmetros representam um cenário de jogo. Não são cotações de mercado nem regras tributárias de qualquer país. A matriz compra e vende de 10 a 150 unidades por fatura. Cada viagem leva um número fixo de dias comerciais.

| Destino | Moeda | Dias | Frete por unidade | Tarifa de entrada | Instalação | Operação diária |
|---|---|---:|---:|---:|---:|---:|
| Buenos Aires | ARS | 3 | R$ 1,20 | 6% | R$ 700 | R$ 19,50 |
| Santiago | CLP | 4 | R$ 1,60 | 7% | R$ 850 | R$ 22 |
| Miami | USD | 6 | R$ 2,30 | 12% | R$ 1.500 | R$ 39,50 |
| Hamburgo | EUR | 8 | R$ 2,75 | 10% | R$ 1.450 | R$ 37,30 |
| Lisboa | EUR | 7 | R$ 2,10 | 8% | R$ 990 | R$ 26 |
| Xangai | CNY | 10 | R$ 3,10 | 13% | R$ 1.280 | R$ 36,50 |

A cotação diária usa milionésimos de real por unidade estrangeira. A base é ajustada por uma volatilidade de 8% a 17% multiplicada por choques centrados em zero. Os pesos diário, semanal e mensal são 0,3, 0,6 e 1. Portugal e Alemanha compartilham o mesmo euro. A fatura em centésimos da moeda estrangeira é multiplicada pela cotação e dividida por um milhão, arredondando o resultado para centavos de real.

Cada fornecedor tem um produto preferencial. Seu preço base é 64% do custo de catálogo nesse produto e 81% nos demais, ajustado semanalmente em até 6%. Na exportação, o preço base multiplica o preço de varejo de referência por 0,86 mais o índice de demanda do destino dividido por 40. O frete inclui R$ 24 fixos e a parcela por unidade. O seguro de 1% cobre toda a viagem simulada, sem perdas de mercadorias. Na importação, a tarifa incide sobre fatura, frete e seguro. A comparação industrial usa o custo da ordem por unidade aprovada antes da distribuição.

A filial aceita até 300 itens e uma remessa em trânsito. A remessa interna paga o frete e adiciona seguro e tarifa calculados sobre o custo de catálogo. O preço local convertido acompanha o câmbio, o destino e o preço selecionado de 80% a 140% da referência. A demanda diária por produto usa o índice do destino, o evento do mês, uma parcela aleatória da semente e um fator de preço de 1 + 0,02 × (100 − percentual). A filial vende no máximo o estoque disponível.

## Governança

Fundar o conselho custa R$ 300. O cargo escolhido muda o indicador de acompanhamento. Cada contrato executivo dura 30 dias e a delegação exige aprovação explícita para um produto, uma filial e um limite de R$ 100 a R$ 3.000 em transporte. A verba não fica bloqueada. A avaliação ocorre na virada do dia, após a chegada das cargas. Um envio exige caixa, espaço, prazo e manutenção da reserva da matriz. Revogar interrompe apenas as remessas futuras. O contrato continua até o vencimento.

| Diretoria | Honorários | Enviar se o saldo local for até | Lote | Reserva mínima na matriz |
|---|---:|---:|---:|---:|
| Ana Braga | R$ 240 | 12 | 30 | 35 |
| Caio Vidal | R$ 320 | 24 | 50 | 20 |
| Lara Dias | R$ 410 | 38 | 80 | 5 |

## Demanda, produção e assinaturas

**Demanda.** A amostra usa até 7, 14 ou 30 dias completos entre os últimos 31 dias com atividade. Procura é o total de unidades solicitadas, mesmo sem mercadoria ou capacidade de atendimento. A variância descritiva divide por N. A frequência de dias com vendas inferiores à procura estima o risco de falta. O preço médio é a média das 12 observações horárias em reais. O painel mostra a correlação de Pearson e o coeficiente angular da regressão de procura sobre preço. Sem dispersão no preço, a inclinação é indefinida. Outra regressão, sobre a posição do dia observado, prevê o próximo dia com arredondamento e piso zero. Uma única observação serve diretamente de previsão.

**Reposição.** A procura prevista se distribui igualmente pelas 12 horas. Cada venda usa o estoque anterior à chegada no fim da hora. A política acumula as perdas até o prazo proposto. Depois calcula o maior déficit nas 36 horas seguintes, já considerando remessas pendentes. Cada linha é uma alternativa independente. A Vale usa o prazo normal de 24 h. A compra sugerida respeita espaço e cota. A confirmação verifica recursos financeiros. Para o exterior valem os limites da fase 7.

**Projetos.** A equipe trabalha 6, 12 e 6 h. Há uma folga de 6 h até o prazo. Cada etapa custa um terço do orçamento. A etapa normal tem 20% de risco de custar mais R$ 45 e 6 h. O reforço multiplica o custo por 1,25 e divide a duração por dois, sem retrabalho. A contratação requer caixa para cobrir o pior caso. Atrasos custam R$ 30 por bloco de 12 h iniciado. A semente, o projeto e a etapa fixam o risco.

**Padaria.** Para pães, tortas e biscoitos em lotes inteiros x, y e z, o forno limita 3x + 2y + z a 24 e a equipe limita x + 3y + 2z a 24. A margem é receita menos ingredientes, energia e sobras. O ótimo considera também o caixa antes das vendas e os pedidos disponíveis por item. Um bloco consome 2 kWh ao custo fictício de R$ 1 por kWh. Cada lote perde duas porções de R$ 0,75. A eficiência reduz energia em 25% e o projeto de desperdício divide perdas por dois, arredondando para baixo, com ganho único de quatro pontos de reputação até o teto de 100. O fator ilustrativo de 0,1 kg CO₂e por kWh representa apenas eletricidade.

**SaaS.** Cada campanha alcança de 9 a 15 contatos ou, por R$ 180, de 36 a 42. Preços de R$ 19, R$ 29 e R$ 49 convertem 65%, 46% e 23% dos contatos, arredondando para baixo. Hospedagem de R$ 6 por conta. A cada 30 dias, cancelam 5%, 10% ou 20% da base, arredondando para cima. O jogador pode lançar uma campanha na hora da renovação ou quando a base esvazia. A mensalidade escolhida vale para toda a base no ciclo seguinte.

## Cenários históricos

A Loja Horizonte é fictícia. Todas as quantidades em fichas, preços, juros, limites, períodos e volumes do exercício são hipóteses de jogo. As rodadas não reproduzem séries econômicas ou a duração de medidas legais. O objetivo é fechar a terceira com pelo menos 100 fichas. O saldo de estoque passa para a rodada seguinte sem valor de liquidação. O caixa paga 18 fichas fixas e 10% de juros sobre o crédito usado, arredondados para cima. Cada ficha acima do preço de referência reduz a procura em três unidades, com piso zero. Cada ficha abaixo adiciona três.

| Contexto e referência para consulta | Hipótese da simulação |
|---|---|
| Inflação dos anos 1980 • IBGE, IPCA, SIDRA, tabela 1737 | O custo passa de 5 a 8 e 12 fichas |
| Cruzado • Decreto-Lei 2.284/1986, art. 35 | Teto de 9 fichas com custos crescentes |
| Collor • Lei 8.024/1990, arts. 5º e 6º | 60 fichas retidas até o final |
| Real • Leis 8.880/1994 e 9.069/1995 | Custo estável e pedidos em alta |
| Câmbio flutuante • Banco Central, Comunicado 6.565 de janeiro de 1999 | Custo dobra na segunda rodada |
| Crise financeira • Banco Central, Relatório de Inflação, dezembro de 2008 | A loja não tem acesso a empréstimos |
| Recessão • IBGE, Sistema de Contas Nacionais, Brasil 2016 | Procura base de 19, 12 e 8 unidades |
| Pandemia • Banco Central, Relatório de Inflação, junho de 2020 | A loja não recebe compras na segunda rodada |

A consulta direta às publicações ficou pendente por bloqueio de rede. A versão utiliza descrições qualitativas e não transcreve dados dessas séries.

## Dificuldade e caixa na fase 9

| Nível | Capital pessoal | Aluguel | Preço rival | Intensidade sazonal da procura | PL mínimo para expansão a crédito |
|---|---:|---:|---:|---:|---:|
| Iniciante | R$ 25.000 | 85% | 104% | 55% | R$ 8.000 |
| Normal | R$ 20.000 | 100% | 100% | 100% | R$ 10.000 |
| Realista | R$ 18.000 | 108% | 96% | 115% | R$ 13.000 |
| Especialista | R$ 16.000 | 115% | 93% | 135% | R$ 16.000 |

O aluguel da loja considera o bairro, a formação e o nível antes de arredondar em centavos. A cotação da manhã do concorrente é multiplicada pelo fator do nível e arredondada. O multiplicador sazonal no varejo brasileiro é 1 + (fator mensal − 1) × intensidade. Um mês com procura de 70% no nível Normal fica em 83,5% no Iniciante e 59,5% no Especialista. Eventos locais, atacado, bolsa e mercado externo mantêm suas regras próprias.

O crédito de expansão exige o patrimônio da tabela, ao menos R$ 2.000 em caixa, último mês lucrativo, ausência de passivos e crédito ainda disponível. A linha emergencial mantém as condições originais. O titular pode aportar dinheiro pessoal disponível, independentemente de já ter usado crédito.
