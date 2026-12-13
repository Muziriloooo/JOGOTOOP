# Histórico de versões

## 0.1.0 • 13 de dezembro de 2026

Primeira carreira comercial em São Paulo. Inclui personagens configuráveis, três bairros, montagem e exploração da loja, concorrência, eventos mensais, preços, contratações, relatórios e conquistas. Gravação em IndexedDB, recuperação de cópia anterior e intercâmbio JSON. Edição para servidor e HTML autônomo.

### Verificações desta entrega

- TypeScript e build de produção passaram. O empacotador avisou sobre a diretiva use client do Lucide. O projeto executa inteiramente no cliente.
- 15 testes do Vitest passaram. O caso PEPS reproduziu lucro de R$ 2.600, estoque de R$ 4.000, caixa de R$ 18.600 e PL de R$ 22.600. Também houve testes de média móvel, pagamentos parciais, lançamentos a prazo, financiamento, juros, depreciação e antecipações.
- Simulações de 36 meses com três sementes e de 12 meses com diferentes bairros, perfis e preços. Os testes conferiram equilíbrio patrimonial, caixa, estoque físico, reprodução e progressão.
- Quatro testes do Playwright passaram no Chromium em Linux. Incluem uma carreira de 12 meses com relatórios mensais, importação, exportação, recuperação, HTML sem recursos de rede e reinício do navegador com perfil persistente.
- O teste do HTML entrega os bytes do arquivo como documento e bloqueia as demais requisições. O Chromium gerenciado bloqueou a navegação direta por file://. A execução por duplo clique no Windows e outros navegadores ainda precisa de validação.
