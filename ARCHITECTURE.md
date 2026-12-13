# Arquitetura
Aplicação local TypeScript, React e Vite. Canvas 2D para desenhar o salão e sprites sem GPU dedicada. A cidade usa arte original em camada separada. Evitamos uma segunda árvore de componentes de cena e um servidor na primeira versão.

- src/systems reúne regras por domínio. Somente o diário altera os saldos.
- src/game orquestra comandos, tempo discreto e apresentação do mundo. Nenhum relógio de parede ou aleatoriedade gráfica participa das contas.
- src/ui contém controles e janelas. Os comandos são a fronteira para uma futura sincronização.
- src/persistence guarda histórico reproduzível em IndexedDB. Testes em tests.
- A loja compra produtos acabados com entrega imediata ou programada. Indústria e gestão de frota própria estão previstas para a fase 4.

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
