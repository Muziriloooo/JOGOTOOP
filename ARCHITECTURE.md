# Arquitetura
Aplicação local TypeScript, React e Vite. Canvas 2D para desenhar o salão e sprites sem GPU dedicada. A cidade usa arte original em camada separada. Evitamos uma segunda árvore de componentes de cena e um servidor na primeira versão.

- src/systems reúne regras por domínio. Somente o diário altera os saldos.
- src/game orquestra comandos, tempo discreto e apresentação do mundo. Nenhum relógio de parede ou aleatoriedade gráfica participa das contas.
- src/ui contém controles e janelas. Os comandos são a fronteira para uma futura sincronização.
- src/persistence guarda histórico reproduzível em IndexedDB. Testes em tests.
- Produção industrial e transporte são da fase 4. A loja compra produtos acabados com entrega imediata.

## Fluxo de dados

1. main.tsx seleciona a carreira e mantém preferências. Menu.tsx cuida da criação e recuperação. Career.tsx coordena comandos, janelas e o intervalo de tempo.
2. run em game/engine.ts valida a ação com Zod, executa as regras de domínio e guarda a ação aceita. lease integraliza e aluga, place imobiliza, move reposiciona, buy recebe um lote, price muda preço, hire contrata, toggle abre ou fecha, advance processa horas. Uma rejeição não entra no histórico.
3. A cada hora, tick consulta market, competitors, employees e events. Vendas alimentam o diário, atualizam inventory e geram a lista de clientes da última hora. O encerramento mensal guarda uma cópia dos saldos. accounting calcula relatórios a partir desses dados.
4. World desenha sprites no Canvas de 720 × 480 e a interface CSS projeta os controles sobre os cenários. fixtures representa a ocupação das prateleiras. A movimentação dos clientes representa vendas agregadas por produto e hora. A animação nunca lança vendas.
5. progression e education consultam o estado. Reports e Trade mostram números reais. persistence/save.ts grava o histórico sem depender do desenho ou do intervalo do navegador.

O agendamento real usa 2 segundos por hora em 1×. Os avanços discretos e o relógio contínuo chamam o mesmo código. A execução local evita latência e permite exportação. Para sincronizar no futuro serão necessários identificação de comandos, tratamento de conflitos e autoridade de servidor. Não há backend nesta versão.
