# Formato de carreira v9

IndexedDB, base empire, tabela slots, chave id. Cada carreira possui current e até uma cópia previous. O menu ordena pela data de gravação. O jogo salva após cada comando e no botão Salvar. Uma única transação troca a versão corrente e a anterior. O carregamento tenta reconstruir a atual e, em caso de erro, recupera a anterior em outro slot. A importação também cria outro slot.

| Campo JSON | Conteúdo |
|---|---|
| version | 9 na gravação, 1 a 9 na leitura |
| player | Nome, idade inicial, perfil, aparência, dificuldade opcional e semente de 0 a 999999 |
| history | Comandos válidos em ordem de execução |
| date | Milissegundos desde a época Unix |
| checksum | FNV-1a de 32 bits em hexadecimal sobre o JSON dos campos anteriores em ordem de esquema, por unidade UTF-16 |

O checksum detecta danos acidentais. Qualquer pessoa com o arquivo pode recalculá-lo. Evite importar arquivos de fontes desconhecidas. O Zod valida o formato, depois o motor reproduz cada comando, inclusive validações de caixa e estoque. Saldos, lotes, funcionários, mobiliário, conquistas e relatórios são reconstruídos. Posição visual, zoom, janelas e velocidade são transitórios. O jogo sempre retoma em pausa. Preferências ficam em localStorage.

O histórico agrupa avanços consecutivos até 360 horas. A carreira suporta 100 mil comandos armazenados ou 100 anos simulados. O custo de carregamento cresce com a duração. Não edite uma mesma carreira em duas abas simultaneamente.

## Compatibilidade

O contrato inicial sem campo method é interpretado como PEPS. Os arquivos v1 passam pela verificação original antes da reprodução. O motor recria as contas novas com saldo inicial zero e acumula a série de procura. Os comandos order, mix e borrow valem a partir da v2. A v3 acrescenta expand, visit, transfer, ship, train, relocate, campaign, contract e finance, além de mais dois candidatos. A matriz guarda o histórico único. O comando visit define de onde saem os repasses e qual salão volta a aparecer ao carregar. Uma carreira v1 ou v2 entra com uma única loja e mantém o mercado original até a primeira expansão. A v4 aceita plant, supply, produce, warehouse, van, service e dispatch. Arquivos v1 a v3 começam sem instalação industrial e preservam as lojas existentes. Os testes comparam os saldos da matriz e da filial de Mercado-Ipe.json com os observados na versão 0.3.0. A reprodução de Fabrica-Ipe.json reconstrói uma ordem e uma entrega simultâneas.

A v5 acrescenta `work` e `study` com identificador e resposta, `solve` com identificador e decisão e `chapter` com o índice do próximo capítulo. A reprodução valida cada solução e cada meta no instante do comando. As posições de projetos, cursos e cenários são identificadores persistentes. Preserve a ordem dos catálogos e as regras dos desafios ao ampliá-los.

A reprodução de uma rede v4 reconhece a experiência prática e reconstrói os dados da carga a partir dos despachos antigos. As atividades de estudo e os capítulos começam sem conclusão registrada. O teste de migração compara os resultados anteriores de Fabrica-Ipe.json com `tests/fixtures/resultado-v4.json`.

A v6 aceita a reserva opcional em centavos em `lease`. A ausência de `reserve` mantém o aporte integral. Versões anteriores rejeitam o campo e os novos comandos. `trade`, `invest` e `redeem` indicam a carteira. `payout` distribui lucro ao titular. A holding usa `holding`, `audit`, `acquire`, `inject`, `dividend`, `merge`, `dispose` e `liquidation`. As ofertas aceitas gravam o percentual do preço pedido, com a avaliação refeita a partir do mês e da semente.

O motor reconstitui cotações, posições, juros, livros e eliminações. Preserve os índices dos ativos e empresas, as fórmulas e a ordem dos eventos para manter a reprodução. A referência `tests/fixtures/resultado-v5.json` guarda os saldos consolidados e a Academia da versão anterior.

A v7 acrescenta `import`, `export`, `overseas`, `remit`, `supplyAbroad`, `markup`, `board`, `appoint`, `delegate` e `revoke`. Os valores de caixa e limites são centavos inteiros. O histórico registra mercado, produto, quantidade e decisão de travar a taxa conforme a operação. As cotações, viagens, remessas automáticas e os resultados dos escritórios são reconstruídos com a semente e a hora. Os índices de países, cargos e executivos fazem parte do contrato de reprodução.

Históricos anteriores à v7 começam sem filiais externas, contratos ou conselho. Comandos internacionais em versões anteriores são rejeitados. A referência `tests/fixtures/resultado-v6.json` preserva os saldos, a carteira, o nome da holding e a hora de Grupo-Ipe.json antes da migração.

A v8 acrescenta `stage` (projeto e reforço), `bake` (três quantidades inteiras), `pilot` (plano e anúncios), `scenario` (cenário, compra e preço) e `retry` (cenário). A ordem dos projetos, das receitas, das mensalidades e dos exercícios faz parte da versão. O leitor rejeita esses comandos em versões anteriores. O histórico reconstitui dias de procura, perdas e consumo antigos, sem aplicar benefícios retroativos. Guarda-se o placar pelo histórico de tentativas. O arquivo `tests/fixtures/resultado-v7.json` foi gerado com o motor anterior a partir de Ipe-Global.json e permite comparar contratos, saldos consolidados, conselho e relógio.

A v9 admite `player.difficulty` com os nomes Iniciante, Normal, Realista ou Especialista. O campo ausente mantém o modo Normal, inclusive nas cópias de partidas antigas. O comando `contribute` registra o aporte à matriz em centavos. O leitor recusa esse comando e o campo de dificuldade em arquivos v1 a v8. O arquivo `tests/fixtures/resultado-v8.json` guarda saldos, projetos, assinaturas, conselho e embarques de Ipe-Estrategia.json antes da mudança.

O menu reconstrói partidas em blocos, tanto na importação quanto ao usar a cópia anterior. Só apresenta a carreira depois de conferir o arquivo e executar todas as ações. Preferências de áudio, texto, contraste, movimento, atalhos e pausa automática ficam na chave local `preferences`, separadas dos dados econômicos.

A próxima gravação usa a v9. A base local permanece na versão estrutural 1 porque a tabela de slots é a mesma. Os jogos antigos não leem a v9. Os arquivos em tests/fixtures foram gerados antes da alteração do motor e permitem conferir a migração. Versões desconhecidas são recusadas. Para alterar o contrato ou os coeficientes econômicos, mantenha o leitor anterior, teste um arquivo de referência e migre uma cópia verificando saldos, estoque, tempo e demonstrações antes de substituir dados.

## Backup

Em Menu, use Exportar para guardar um JSON. Para restaurar, use Carregar jogo e Importar carreira. Arquivos locais, perfis, portas e navegadores podem ter áreas de armazenamento diferentes. Exporte antes de limpar o navegador, trocar de máquina ou atualizar a versão portátil. Os arquivos incluem o nome escolhido pelo jogador.
