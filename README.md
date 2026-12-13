# Business Empire — From Zero to Billionaire

Construa empresas. Domine mercados. Transforme conhecimento em poder econômico.

Jogo de estratégia em português para navegador desktop. A primeira carreira começa em São Paulo com R$ 20 mil. Sua meta é manter uma loja aberta por um ano, fechar um mês com lucro e formar uma reserva. É possível continuar depois de dezembro.

## Baixar o jogo

[**Baixar Business Empire 0.2.0 em HTML**](https://github.com/Muziriloooo/JOGOTOOP/raw/refs/heads/main/downloads/Business-Empire-0.2.0.html) · [Código-fonte em ZIP](https://github.com/Muziriloooo/JOGOTOOP/archive/refs/tags/v0.2.0.zip)

Salve o HTML no computador e abra o arquivo no navegador. Se já tiver uma carreira, exporte uma cópia antes de trocar de versão.

## Primeira partida

1. Em **Nova carreira**, escolha uma aparência, nome, idade e formação. A semente opcional reproduz as condições iniciais.
2. Compare o aluguel e o movimento dos três bairros. Escolha um ponto, nomeie a loja e defina PEPS ou média móvel. O contrato transfere todo o capital para a empresa.
3. Em **Construção**, escolha o caixa e clique no piso. Repita com uma prateleira. Cada prateleira acomoda 300 itens.
4. Em **Estoque**, compre um mix e confira os preços do concorrente. Use **Aplicar preço** para testar sua margem. Em **Equipe**, avalie se vale a pena contratar. Você pode atender sozinho.
5. Use **Abrir loja**. Observe os clientes, o dinheiro recebido e os itens restantes. Avance uma semana e reponha os produtos em falta. O **Jornal** informa os efeitos do mês.
6. Use **Avançar → Fechar mês** para pagar as despesas automaticamente e consultar o resultado. Compare o lucro com a variação do caixa. Revise as decisões e tente completar as dez conquistas.

## Novidades da versão 0.2.0

- **Estoque** compara os custos por produto. O Atacado Serra entrega na hora. A Cooperativa Vale exige pagamento e reserva de espaço agora, com chegada em dois ou três dias. O frete já está incluído.
- **Entregas** mostra as viagens, previsões e atrasos. Avance até a próxima chegada para ver o caminhão descarregar na loja. Se o mês terminar antes, examine o fechamento e retome a viagem.
- **Previsão de falta** usa a demanda observada em até sete dias de funcionamento. Começa após doze horas abertas. Reponha com antecedência ou use o atacadista local para cobrir uma falta imediata.
- **Crédito** oferece uma única linha de R$ 6.000 se o caixa cair abaixo de R$ 2.000. Confira juros e parcelas antes de contratar. A inadimplência mantém a dívida em aberto.
- **Primeiro fechamento** liga o lucro da DRE aos ativos do balanço e à variação do caixa. Desative a assistência em Configurações se preferir analisar por conta própria.

Para transferir uma carreira da versão anterior, use **Menu → Exportar** no jogo antigo e **Carregar jogo → Importar carreira** no novo. A importação cria uma carreira separada. Guarde o arquivo antigo, pois a versão 0.1.0 não lê os novos arquivos.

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
| Fechar janela ou abrir menu | Esc |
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
| npm run build | Verificação TypeScript e compilação em dist |
| npm run preview | Servidor da compilação existente |
| npm run portable | Compila e gera dist/Business-Empire.html |
| npm run test:e2e | Gera a versão portátil e testa a interface com Playwright na porta local 4286 |

Para os testes de interface, use `npx playwright install chromium` ou informe o caminho do executável em CHROMIUM_PATH. No Linux, o teste também detecta /usr/bin/chromium. A compilação padrão usa caminhos a partir da raiz do servidor. Cada nova compilação recria dist.

## Escopo

Um estabelecimento, três mercadorias, dois atendentes possíveis, dois fornecedores e um concorrente simulado. A economia simplifica impostos e calendário. A falta simultânea de caixa e estoque pode inviabilizar a carreira. Se o crédito já foi usado e não houver entregas, consulte o resumo do fim da operação e salve o histórico antes de recomeçar. O jogo ainda não tem falência formal, filiais, produção, academia ou multijogador.

Consulte [design](GAME_DESIGN.md), [arquitetura](ARCHITECTURE.md), [economia](ECONOMY_MODEL.md), [contabilidade](ACCOUNTING_MODEL.md), [balanceamento](BALANCING.md), [aprendizagem](LEARNING_MAP.md), [salvamentos](SAVE_FORMAT.md), [plano de entregas](ROADMAP.md) e [histórico](CHANGELOG.md).

## Recursos e licenças

Cenários originais de capa, cidade e loja gerados com OpenAI para o projeto. Personagens, mobiliário, veículos, marca e efeitos sonoros são produzidos com Canvas, SVG e Web Audio. Barlow e Manrope via Fontsource usam SIL Open Font License. Lucide inclui ícones sob ISC e MIT. React, React DOM, Scheduler e Zod usam MIT. O HTML portátil inclui os avisos de licença das bibliotecas distribuídas. As versões estão em package-lock.json.
