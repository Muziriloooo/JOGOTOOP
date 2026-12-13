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
