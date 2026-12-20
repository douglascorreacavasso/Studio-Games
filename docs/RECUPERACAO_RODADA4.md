# Studio Games V3 — Rodada 4/5 — 0.4.2 candidata
Autor: Douglas Corrêa Cavasso. Release 0.4.1 permanece disponível.

## Recuperação de projetos
A oficina 3D e o editor 1D/2D/2.5D guardam cópias dos estados de autoria confirmados, não da simulação nem de campos ainda não aplicados. No aplicativo desktop, as oito cópias válidas recentes de cada tipo ficam sob o diretório de dados do usuário, em `recovery-v1/workspace` e `recovery-v1/template`. Cada cópia é um envelope JSON com SHA-256 do documento original, data, ID e tipo. Escrita temporária, fsync e rename evitam substituir o último arquivo válido em caso de interrupção. Cópias danificadas são sinalizadas e não restauradas. O navegador usa IndexedDB, isolado por origem, com transação de escrita.

A opção Recuperação mostra as cópias, permite criar uma manualmente e restaurar uma anterior após confirmação, preservando o estado atual. O limite é 15 MB por documento e oito cópias válidas por editor. A fila de gravação é assíncrona: aguarde a mensagem de cópia salva antes de encerrar. Projetos exportados em JSON continuam sendo o mecanismo recomendado de backup permanente. Bancos de materiais, imagens externas e dados de outros programas não estão contidos nos snapshots do projeto.

## Atualização Windows x64
Ao iniciar, o Studio verifica silenciosamente a release estável mais recente do repositório oficial. Também há menu **Studio Games → Verificar atualizações**. Somente instaladores com versão superior, nome, URL fixada ao repositório, tamanho e SHA-256 publicados pelo GitHub são aceitos. Com autorização do usuário, o download é feito em arquivo parcial, checado antes e depois da escrita em disco e movido ao nome definitivo. Redirecionamentos HTTPS só são aceitos para os hosts de assets GitHub permitidos. Falhas deixam o programa funcionando normalmente; não executam arquivos.

Como ainda não existe certificado de assinatura de código, **não há execução/instalação automática**. O programa abre a pasta do instalador verificado; o usuário fecha o Studio e executa o EXE. Isso oferece detecção automática e download verificável, sem prometer Authenticode ou proteção contra alteração da própria conta GitHub. A release 0.4.1 será preservada para recuperação; não apague os projetos exportados.

## Provas
- `npm test` inclui testes de recuperação, corrupção, retenção, versão/URL/hash, adulteração e downloads parciais.
- Workflow Round 4 recovery proof testa restauração 2D e 3D após recarregar o editor, com capturas Chromium reais.
- Workflow Windows installer proof tenta baixar e verificar a release 0.4.1 pelo próprio atualizador, compila 0.4.2, verifica interface instalada, recuperação após reabrir, reinstalação, preservação de dados e atualização real 0.4.1 → 0.4.2. A homologação depende dos resultados do CI.
