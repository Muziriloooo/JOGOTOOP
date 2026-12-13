# Histórico de versões

## 0.2.0 • 13 de dezembro de 2026

- Segundo fornecedor com preço, frete, cota, viagens, reservas, atrasos e animação de recebimento. Um comando de mix valida todos os itens antes de debitar o caixa.
- Estimativa de cobertura por mercadoria, alertas de falta e participação do fornecedor nas compras.
- Capital de giro com amortização, juros e controle de vencidos. Resumo de encerramento para a loja sem recursos. Mais duas conquistas.
- Primeiro fechamento guiado. Balanço e DRE agora distinguem mercadoria em trânsito, financiamento e juros.
- Leitura de carreiras v1 e gravação v2. Compatibilidade conferida contra histórico e resultados capturados com a versão anterior.

### Verificações desta entrega

Passaram os 26 testes do Vitest, a compilação TypeScript e Vite e os sete testes de interface no Chromium em Linux. Foram exercitados atraso e recebimento após recarga, reserva de espaço, cota diária, estoque em trânsito na virada mensal, resgate por crédito, quitação, falta de recursos e importação de carreira antiga. A edição portátil foi testada como documento único com acesso a recursos externos bloqueado. O duplo clique no Windows permanece sem teste.

## 0.1.0 • 13 de dezembro de 2026

Primeira carreira comercial em São Paulo. Inclui personagens configuráveis, três bairros, montagem e exploração da loja, concorrência, eventos mensais, preços, contratações, relatórios e conquistas. Gravação em IndexedDB, recuperação de cópia anterior e intercâmbio JSON. Edição para servidor e HTML autônomo.

### Verificações desta entrega

- TypeScript e build de produção passaram. O empacotador avisou sobre a diretiva use client do Lucide. O projeto executa inteiramente no cliente.
- 15 testes do Vitest passaram. O caso PEPS reproduziu lucro de R$ 2.600, estoque de R$ 4.000, caixa de R$ 18.600 e PL de R$ 22.600. Também houve testes de média móvel, pagamentos parciais, lançamentos a prazo, financiamento, juros, depreciação e antecipações.
- Simulações de 36 meses com três sementes e de 12 meses com diferentes bairros, perfis e preços. Os testes conferiram equilíbrio patrimonial, caixa, estoque físico, reprodução e progressão.
- Quatro testes do Playwright passaram no Chromium em Linux. Incluem uma carreira de 12 meses com relatórios mensais, importação, exportação, recuperação, HTML sem recursos de rede e reinício do navegador com perfil persistente.
- O teste do HTML entrega os bytes do arquivo como documento e bloqueia as demais requisições. O Chromium gerenciado bloqueou a navegação direta por file://. A execução por duplo clique no Windows e outros navegadores ainda precisa de validação.
