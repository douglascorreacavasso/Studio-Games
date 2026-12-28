# CAIN no Studio Games 0.4.1

## Contrato e uso

Abra `oficina.html`, escolha Projeto > CAIN · Missões criativas. Selecione universo, mecânica, dificuldade, semente, tempo e orçamento por layout. O gerador combina universos narrativos originais, alvos e obstáculos de uma grade 4 × 4. Mecânicas: sequência ordenada, coleta, entrega e travessia com prazo. Até 12 tentativas, até 3 assinaturas estruturais distintas. Isso não é um gerador universal de jogos, nem prova de originalidade global.

`creative-mission.js` traduz cada layout em ações tipadas de deslocamento e objetivos, cria geometria nativa e valida `SGCore`, `SGSolid` e `SGWorkspace`. `cain-planner-bundle.js` é compilado offline de módulos CAIN R17–R24 fixados no manifesto; SHA256 local, sem `eval` ou rede. A* determinístico padrão, R24 opcional e fallback R22 quando não existe evidência de macro. O verificador executa `SGGame.step` e `SGMini.step` a 60 Hz com entrada real, sem teleportar, verifica vitória antes do prazo e preserva a cena fonte. Layout impossível, prazo ou orçamento excedido: abstenção. O recibo contém hash da cena/contrato/prova. A fase não é inserida sem confirmação; desfazer restaura o workspace. Exporta `studio.games.workspace/1` e recibo JSON. PLAYER, formatos XODÓ e exportações legadas não mudam. O feedback de utilidade apenas ordena alternativas repetidas na memória local limitada por fingerprint de workspace, sem treinar ou fundir pesos.

## Evidência congelada

Base 4e18edc94dcdc303d3d42726559f310e9515dbd8. Holdout separado por semente de desenvolvimento, 4 mecânicas × 3 dificuldades × 6 sementes por orçamento, 144 layouts pareados, 288 execuções; mesmas condições e oracle BFS independente. Nenhuma recalibração depois do seed. Orçamento 600: 25/72 vitórias e 47 abstenções para ambos, A* 33.200 vs R24 33.006 transições. Orçamento 1000: 42/72 vitórias e 30 abstenções para ambos, A* 45.157 vs R24 44.897 transições. Zero inválidos; tempos de jogo idênticos, nenhuma macro adaptativa liberada. Redução de transições de 0,58%, planner R24 mais lento localmente (1,66–2×); não comprova vantagem prática, portanto A* permanece padrão. SHA256 do recibo de holdout: `43bee8ee51266a50a269c23e11f2906479ed210f1ada385859f20d5e939b2dcb`.

Sete testes unitários novos e 23 regressões selecionadas: 30/30. Edge headless: 3 alternativas em dois pedidos distintos, exportação workspace e recibo, feedback, inserção após confirmação, modo teste, desfazer, zero erros JS. A verificação de movimentos prova vitória na simulação, não preferência humana ou qualidade artística. Sem mídia privada ou protegida. Sem ganho estatístico geral, sem atualização automática de PLAYER.

PLAYER instalado: importador canônico aceitou `player.project/2`, preservou o source original mas indicou `RUNTIME_NOT_MAPPED` na conversão canônica (sem promessa de equivalência de física). O importador nativo Studio embutido preservou o desafio 3 e workspace/1.

## Pacote Windows 0.4.1

Electron 40.10.6 e electron-builder 26.18.0 fixados em `package-lock.json`, 284 tarballs oficiais com integridade. Ícone Windows rasterizado do SVG original (sem redesign). NSIS x64 sem assinatura de código; não há certificado configurado. Validação Electron real da instalação de QA: 3 alternativas e zero erros JS; perfil QA separado, desinstalação e reparo verificados. Instalação limpa de produção comparada com 76/76 arquivos do payload. Desinstalar pelo próprio desinstalador restaura o estado anterior sem Studio Games standalone; checkout anterior e PLAYER preservados. Hash SHA256 do instalador `6cb3a4e6a3021774be206631e081f9567fdc927280b566ab3afb8c7ca2da5b71`; executável `5797ba1abfa6176720b6b078837e98983d068927dd40ba80a24b5ad234c733c8`; asar `94ff0771c67fda7ddf3e39b6990ae7d5420cb84e9812472aa0f7b462a429193f`.

## Reconciliação 0.4.3 (candidato)

Base main `3141360edb007e536148d59ea9274dffc15b1c74`, inclui recuperação, atualizador e os avanços 0.4.2 que não existiam no checkout 0.4.0 inicial. Não copiar ícone, desktop/recovery, renderizador, bridge, RPG ou templates da versão anterior. As provas e hashes acima são da versão 0.4.1 instalada, não da futura 0.4.3.

Regressões ampliadas sobre base 0.4.2: 81/81 (recovery/update, NPC/RPG, editor pixel, ponte de malha PLAYER e criação). O algoritmo e nove arquivos de runtime têm bytes idênticos à prova congelada. QA de interface Edge: dois pedidos, 3 alternativas cada, recibo, inserção reversível, feedback, modo teste, e recuperação IndexedDB do projeto após reiniciar a página; zero erros JS. O gate NSIS e instalação 0.4.3 foram concluídos, conforme evidência abaixo.

O teste CI do instalador 0.4.3 usa a release anterior oficial 0.4.2, digest SHA256 `fef713221506bc926d7b7c384f43a43107286d8b542b8ba3832aba924e8f0e4f`, conferido pelo próprio updater, e amplia somente o modo smoke nativo para verificar três propostas sem modificar a cena. Não há alteração no mecanismo de recuperação/atualização de produção.

## Homologação e instalação 0.4.3

Artefato oficial do CI Windows run `52235576146`, commit de código `5dbd671310374b5974180b3fac9fb4fab921d42a`, aprovado (npm ci, npm test, build, release 0.4.2 verificada, instalação, reparo, upgrade, recuperação, criatividade e desinstalação). ZIP artefato 18025489011 SHA256 `a221c3a6d756117d22861bf79e7a3afb8b4f0634e39a594e1a01adb5af09d91e`. Instalador SHA256 `daab9abb41fa6d649f4f210c83421a2129f84f6355c9a89d45130ddc61a5cf31`; exe `6cdf1643be70be98eb6c439dc559d308916140ab0eee0846c0369d59cdf05ac5`; ASAR `7b4dba8ac855c0c7414e1f8500ab3a9350108f4575be0c02bd66e663f6c3944f`. Download e validação local dos recibos, lockfile, 76 arquivos, pins exatos e arquivos de integração. Atualização local 0.4.1→0.4.3 com backup de 77 arquivos incluindo desinstalador, perfil existente preservado e atalhos corretos. Smoke pelo executável realmente instalado, em perfil QA separado, confirmou 0.4.3, oficina criativa, RPG, 13 modelos e recuperação. Sem afirmar ganho estatístico geral. PLAYER não alterado. Instalador sem assinatura Authenticode; o hash prova identidade dos bytes, não assinatura do fornecedor.
