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

Clientes pagam a empresa. Atacadista, fornecedor de móveis, locador, funcionários e governo recebem as saídas correspondentes. Não há crédito jogável. Renda das famílias, caixa do rival, concorrência entre bairros e inflação geral ficam fora desta versão. A simulação ensina relações de causa e efeito em um mercado aberto simplificado.
