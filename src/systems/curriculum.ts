// Exercícios em unidades inteiras. Valores da carreira são sempre registrados em centavos.
export const fields = [
  'Administração',
  'Contabilidade',
  'Economia',
  'Finanças',
  'Logística',
  'Pessoas',
] as const
export type Field = 0 | 1 | 2 | 3 | 4 | 5
export type Exercise = {
  title: string
  field: Field
  prompt: string
  answer: number
  explanation: string
}
function course(
  title: string,
  field: Field,
  theory: string,
  prompt: string,
  answer: number,
  explanation: string,
  practice: string,
  chapter: number,
) {
  return { title, field, theory, prompt, answer, explanation, practice, chapter }
}
export const courses = [
  course(
    'Administração geral',
    0,
    'Compare a meta com o resultado para decidir onde intervir. A taxa de execução é a entrega dividida pela meta.',
    'Uma loja vendeu 180 de 200 unidades planejadas. Quantos por cento da meta atingiu?',
    90,
    '180 ÷ 200 × 100 = 90%. Faltaram 20 vendas.',
    'Compare a demanda perdida com os itens vendidos.',
    2,
  ),
  course(
    'Contabilidade',
    1,
    'A compra de estoque troca dinheiro por um ativo. O valor dos itens vendidos entra no custo das mercadorias vendidas (CMV).',
    'Você comprou 50 potes a R$ 12 cada e vendeu 30. Qual é o CMV em reais?',
    360,
    '30 × 12 = R$ 360. Os outros R$ 240 continuam no estoque.',
    'Confira Estoque no balanço e CMV na DRE.',
    3,
  ),
  course(
    'Economia',
    2,
    'A elasticidade mede a reação da quantidade a uma mudança de preço. A receita combina os dois efeitos.',
    'Uma loja vendia 100 cafés a R$ 30. A R$ 25, vende 115. Qual é a nova receita em reais?',
    2875,
    '25 × 115 = R$ 2.875. Mesmo com mais vendas, a receita caiu R$ 125.',
    'Teste dois preços em cópias da mesma carreira.',
    2,
  ),
  course(
    'Matemática financeira',
    3,
    'No SAC, o principal cai em partes iguais. Os juros incidem sobre o saldo antes de cada prestação.',
    'Em um empréstimo de R$ 6.000 a 2% ao mês, os primeiros R$ 1.000 já foram amortizados. Quantos reais de juros vêm a seguir?',
    100,
    'O saldo de R$ 5.000 gera R$ 100 de juros. A prestação inclui também a amortização.',
    'Compare o segundo vencimento no Banco Horizonte.',
    5,
  ),
  course(
    'Estatística',
    2,
    'A média resume a procura observada. O estoque de segurança ajuda a absorver desvios em relação a ela.',
    'A procura em três dias foi de 18, 24 e 27 itens. Qual foi a média diária?',
    23,
    '69 pedidos em três dias dão 23 por dia. O pico foi de 27.',
    'Veja a cobertura calculada a partir da procura, incluindo faltas.',
    4,
  ),
  course(
    'Marketing',
    2,
    'A margem incremental desconta das vendas adicionais o custo dos itens, o imposto e a mídia.',
    'A campanha vendeu R$ 700. Itens custaram R$ 400, impostos R$ 28 e mídia R$ 168. Quanto sobrou em reais?',
    104,
    '700 − 400 − 28 − 168 = R$ 104 antes dos custos fixos.',
    'Compare o retorno de dois canais para o mesmo produto.',
    4,
  ),
  course(
    'Logística',
    4,
    'O ponto de pedido cobre a procura até a entrega mais a reserva de segurança.',
    'Uma loja usa 15 unidades por dia, espera 3 dias pela entrega e guarda 10 extras. Com quantas unidades deve pedir mais?',
    55,
    '15 × 3 + 10 = 55 unidades.',
    'Compare a entrega imediata e o prazo da Vale.',
    2,
  ),
  course(
    'Gestão de pessoas',
    5,
    'A capacidade por hora soma as contribuições da equipe. Treinar só aumenta vendas quando há procura e estoque.',
    'A matriz atende 1 item por hora. Ana atende 2 e ganha mais 1 com o curso. Quantos itens cabem em 12 horas?',
    48,
    '(1 + 2 + 1) × 12 = 48 itens.',
    'Confira o atendimento antes e depois do treinamento.',
    4,
  ),
  course(
    'Direito empresarial',
    5,
    'Um contrato estabelece compromissos entre partes. Nesta simulação, o volume mínimo afeta a multa.',
    'A meta é 300 itens, a compra foi de 245 e a multa é R$ 2 por item faltante. Qual o valor em reais?',
    110,
    '55 × 2 = R$ 110 no vencimento. A regra é fictícia.',
    'Compare multa potencial e economia na Serra.',
    4,
  ),
  course(
    'Administração financeira',
    3,
    'Liquidez depende de quando o dinheiro entra e sai. Vendas futuras não pagam as contas de hoje.',
    'Você tem R$ 900, precisa pagar R$ 1.400 agora e vai receber R$ 800 amanhã. Quantos reais faltam hoje?',
    500,
    '1.400 − 900 = R$ 500. Depois do recebimento sobrariam R$ 300.',
    'Verifique o caixa antes de programar uma reposição.',
    5,
  ),
  course(
    'Custos',
    1,
    'O custo de fabricação inclui insumos, serviços, energia, embalagens e depreciação da linha. As unidades boas absorvem perdas normais.',
    'Uma ordem custou R$ 1.470 e entregou 98 unidades boas. Qual o custo unitário em reais?',
    15,
    '1.470 ÷ 98 = R$ 15 por unidade, antes do frete.',
    'Acompanhe o valor em elaboração até a venda.',
    6,
  ),
  course(
    'Empreendedorismo',
    0,
    'A reserva de abertura é o capital que resta depois dos gastos iniciais. Ela ajuda a pagar a operação até as primeiras vendas.',
    'Do aporte de R$ 20.000 saem R$ 1.800 em móveis e R$ 7.200 em estoque. Quantos reais ficam livres?',
    11000,
    'R$ 11.000 ficam em caixa. O restante está em ativos.',
    'Defina uma reserva antes de escolher o bairro.',
    1,
  ),
  course(
    'Estratégia',
    0,
    'Na decisão entre comprar e produzir, compare o custo adicional de cada alternativa no mesmo prazo.',
    'Terceirizar custa R$ 20 por item. Fazer custa R$ 15 mais R$ 500 fixos. Em quantas unidades os custos empatam?',
    100,
    '500 ÷ (20 − 15) = 100 unidades.',
    'Compare o custo entregue pelo CD com o da Serra.',
    6,
  ),
  course(
    'Gestão de projetos',
    0,
    'Um caminho crítico é a sequência que determina a duração mínima do projeto. Atividades paralelas podem terminar em horas diferentes.',
    'Comprar insumos leva 24 horas e revisar a linha leva 6, em paralelo. Depois, a produção leva 15 horas. Qual o prazo total em horas?',
    39,
    'A etapa mais longa leva 24 horas. Somando 15, são 39 horas.',
    'Programe uma revisão enquanto espera os insumos.',
    6,
  ),
  course(
    'Comércio exterior',
    3,
    'O custo de aquisição em moeda local depende da cotação e das despesas adicionais. Este exemplo simplifica os tributos.',
    'Um lote custa US$ 200, o dólar vale R$ 5 e o frete custa R$ 90. Qual o total em reais?',
    1090,
    '200 × 5 + 90 = R$ 1.090.',
    'Compare propostas com frete incluído antes de escolher.',
    7,
  ),
  course(
    'Administração pública',
    1,
    'Um orçamento aprovado impõe um limite. O saldo disponível desconta compromissos assumidos, mesmo antes do pagamento.',
    'Dos R$ 30.000 autorizados, R$ 18.000 já estão comprometidos. Quantos reais podem ser destinados a outro pedido?',
    12000,
    '30.000 − 18.000 = R$ 12.000. O caso simplifica a execução orçamentária.',
    'Compare o saldo em caixa com as obrigações assumidas.',
    5,
  ),
  course(
    'Ética',
    5,
    'A transparência exige registrar perdas verificadas e comunicar divergências, mesmo quando reduzem o resultado.',
    'O relatório indica 140 itens. A contagem física confirma 133. Quantas unidades precisam ser investigadas?',
    7,
    'Há uma diferença de 7 unidades. Documente a contagem antes de ajustar os registros.',
    'Compare quantidades e lançamentos de um lote.',
    3,
  ),
  course(
    'Sustentabilidade',
    4,
    'Reduzir perdas preserva matéria-prima, energia e capacidade. A taxa de perda é a parcela descartada do total processado.',
    'A linha descartava 6 de cada 100 porções. Após revisão, descarta 2. Quantas unidades são poupadas em 200 porções?',
    8,
    '12 descartes caem para 4. A economia é de 8 porções.',
    'Compare o rendimento antes e depois da manutenção.',
    6,
  ),
  course(
    'Pesquisa operacional',
    4,
    'Um recurso escasso deve ser alocado de acordo com a contribuição por unidade desse recurso.',
    'Há 4 horas de máquina. Café gera R$ 60 por hora, mel gera R$ 80. Com procura suficiente, qual é a maior contribuição em reais?',
    320,
    'Quatro horas de mel rendem R$ 320, contra R$ 240 do café.',
    'Compare a margem por hora de linha entre dois produtos.',
    7,
  ),
]

export function assignment(index: number, seed: number): Exercise & { salary: number; saving: number } {
  const n = 10 + (seed % 11)
  const tasks: [string, Field, number, string, number, string][] = [
    [
      'Jovem aprendiz',
      0,
      1000,
      'Conte ' + n + ' caixas com 6 potes cada. Quantos potes há?',
      n * 6,
      'Multiplique o número de caixas por seis.',
    ],
    [
      'Auxiliar administrativo',
      1,
      1500,
      'O caixa abriu com R$ 800, recebeu R$ ' + 10 * n + ' e pagou R$ 90. Qual o saldo em reais?',
      710 + n * 10,
      'Some os recebimentos e desconte os pagamentos.',
    ],
    [
      'Assistente administrativo',
      0,
      1900,
      'Hoje chegaram ' +
        n * 4 +
        ' solicitações. A equipe concluiu ' +
        n * 3 +
        '. Quantas ficaram pendentes?',
      n,
      'Desconte os atendimentos do total recebido.',
    ],
    [
      'Assistente de compras',
      4,
      2300,
      'Para ' +
        n +
        ' itens, a Central pede R$ 20 por unidade. A Vale pede R$ 17 mais R$ 24 de frete total. Qual o menor custo em reais?',
      17 * n + 24,
      'Inclua o frete antes de comparar os totais.',
    ],
    [
      'Analista financeiro',
      3,
      3000,
      'A receita foi R$ ' +
        n * 500 +
        ' e o custo variável foi de 60%. Quanto sobra em reais para os custos fixos?',
      n * 200,
      'A margem disponível é 40% da receita.',
    ],
    [
      'Analista de logística',
      4,
      3400,
      'A procura é de ' +
        n +
        ' itens por dia. O prazo é 3 dias. Some 8 itens de segurança. Qual o ponto de pedido?',
      3 * n + 8,
      'Multiplique a procura pelo prazo e some a reserva.',
    ],
    [
      'Analista de processos',
      4,
      3800,
      'Uma linha produz ' +
        n +
        ' itens por hora e a embalagem só processa 9. Quantas unidades completas saem em 8 horas?',
      72,
      'Use a capacidade da etapa mais lenta.',
    ],
    [
      'Supervisor',
      5,
      4200,
      'Cada atendente processa ' +
        n +
        ' itens por hora. Quantos atendentes atendem ' +
        n * 3 +
        ' pedidos em uma hora?',
      3,
      'Divida a procura pela capacidade individual.',
    ],
    [
      'Coordenador',
      5,
      5100,
      'O orçamento de treinamento é R$ ' +
        n * 100 +
        '. Cada curso custa R$ 200. Quantos cursos inteiros cabem?',
      Math.floor(n / 2),
      'Divida pelo custo e descarte a parte fracionária.',
    ],
    [
      'Gerente',
      2,
      6000,
      'O preço foi de R$ ' +
        n +
        ' para R$ ' +
        2 * n +
        '. As vendas caíram de 100 para 60 itens. Em quantos reais a receita cresceu?',
      20 * n,
      'Calcule a nova receita e subtraia a antiga.',
    ],
    [
      'Diretor',
      3,
      8000,
      'Uma máquina de R$ ' +
        n * 1000 +
        ' poupa R$ 1.000 por mês. Em quantos meses o investimento se paga, sem juros?',
      n,
      'Divida o investimento pela economia mensal.',
    ],
    [
      'CEO contratado',
      0,
      10000,
      'Duas unidades faturaram R$ ' +
        n * 1000 +
        ' e R$ 6.000, incluindo R$ 1.000 entre elas. Qual a receita externa em reais?',
      n * 1000 + 5000,
      'Elimine as transações internas.',
    ],
  ]
  const [title, field, pay, prompt, answer, explanation] = tasks[index]
  return { title, field, prompt, answer, explanation, salary: pay * 100, saving: pay * 20 }
}
export const jobCount = 12
