# Studio Games — Plano diretor de engenharia e validação
**Data:** 15/12/2026 · **Base auditada:** main, commit 10579527e662a6daefe8dec1ed5e937c6ecd4081 · **Status:** planejamento; metas abaixo não são funcionalidades entregues.

## 1. Missão e produto
Construir uma oficina local de criação de jogos que transforme uma intenção em um projeto editável e jogável: modelar ou importar um cenário e um personagem; vincular anatomia e movimentos; descrever objetivos; simular; ajustar; exportar e distribuir. O foco é o criador independente, não competir simultaneamente com todos os editores profissionais. A primeira fatia vertical deve funcionar de ponta a ponta: construir uma sala sólida, importar ou gerar um personagem, alinhar o esqueleto, criar um movimento, ordenar busca de um item, navegar sem atravessar paredes, executar a ação, salvar/reabrir o projeto e jogar. Os 30 minijogos são casos de uso e testes de regressão, não apenas galeria. Blender é parceiro de produção offline; XODÓ é integração com contrato versionado. Aplicativo local é o produto; web é laboratório/vitrine, sem dependência de servidor para criar.

## 2. Diagnóstico baseado no código
| Área | Evidência atual | Risco/prioridade |
|---|---|---|
| Dados | project.js valida studio.games/1; workspace.js guarda snapshots completos (40), valida níveis e limita projeto a 10 MB | Duplicação de validação; memória, migração e bypass replaceScene/replaceWorkspace; P0 |
| Geometria | renderer.js gera primitivas; mesh.js gera caixa e malhas editáveis; solidity.js recria caixa/rampa para SAT; Blender possui construção separada | Vértices/triângulos divergentes; cone e rampa do render têm faces degeneradas; P0 |
| Colisão | solidity.js tem SAT de convexos pequenos, AABB conservadora, interseção triangular amostrada, sweep de yaw/escala | Não há solver de contatos, BVH robusta ou CCD de pele; unidades e tolerâncias fixas; P0 |
| Física | runtime.js usa passo 1/120, gravidade por eixo, restituição, limite de velocidade, chão procedural e caixas de pose | Bounds de mesh estática diferem do editor; resolução depende da ordem, falso apoio em AABB, sem impulso/rotação dinâmica; P0 |
| Navegação | navigation.js usa grade horizontal até 81x81, A* com fila linear, margens por dimensão nominal e exclui grupos | Diverge dos limites reais; não trata escadas, altura, corredores estreitos ou deadlocks; P0/P1 |
| Rig | rig.js tem 17 ossos fixos, pesos gaussianos, corpo unificado, IK CCD, OBJ, 10 clipes procedurais | Sem limite articular, volume/contato garantido, IK simultânea, retargeting ou importação industrial; P1 |
| Runtime de movimento | amostras a 24 Hz em cache e passo de física 120 Hz; eventos da linha do tempo | Eventos podem ser perdidos em pose rejeitada; término por tempo não é sucesso; giro no duelo contorna sweep; P0 |
| Comportamento | tarefas goto/collect/play/duel e FSM anterior | Sem estados de falha explícitos, timeout, editor de grafo ou coordenação; P1 |
| Editor | editor.js ~75 KB, 290 linhas densas; DOM, estado, ações, render loop e ferramentas no mesmo módulo | Alto risco de regressão; refatoração incremental por bancada, não reescrita total; P0 |
| Render | WebGL com níveis 1–10, PBR aproximado, sombras, fallback CPU, Blender offline | Níveis descrevem metas, não garantia AAA; superfícies renderizadas e físicas precisam de contrato único; P1 |
| Entrega | Electron, instaladores declarados Win/Linux/macOS, extensão VS Code e bridge Blender | Build configurado não equivale a instalador homologado; P2 |
| Evidência | CI 129/129; auditoria de topologia 49486012479 aprovada; 45 cenas e 260 amostras anteriores | Contagem de testes não garante cobertura; medir cenários, falhas, desempenho e falsos positivos; P0 |

## 3. Decisões arquiteturais
1. Fonte única de geometria local em Y-up (x,z centrados, y a partir da base); unidades físicas explicitadas. Render, collider, picking, export e navegação derivam da mesma representação ou de aproximações declaradas.
2. Separar documento autoral imutável, comandos transacionais, estado de simulação efêmero e recursos de GPU. Nenhuma ação do runtime grava na cena sem comando explícito.
3. Definir classificação: sólido fechado, casca decorativa, sensor, collider proxy, corpo articulado. Contato permitido; penetração indevida rejeitada ou resolvida. Cavalidades legítimas e sólidos separados têm semântica explícita. Não transformar tudo em AABB ou dispensar colisão por grupo.
4. Broad phase indexada; narrow phase apropriada à classe; trajetória contínua certificada quando disponível. Resultados triestado: livre, bloqueado, indeterminado. Indeterminado não é aprovação. Tolerância dependente de escala; logs de par, tempo, fase e método.
5. Fase física deve usar mesma representação que editor. Animação: pose solicitada → limites → IK → colisões/volume → pose aceita → eventos; não disparar ação baseada em pose rejeitada.
6. NPC: objetivo com pré-requisitos, ação, critérios de sucesso/falha, timeout, replanejamento, recuperação; clip animado é consequência, não substituto de objetivo. Combate permanece mecânica virtual de jogo.
7. Preferir bibliotecas testadas para tarefas robustas (p.ex. estudar Rapier/Bullet para dinâmica e CCD, glTF para interoperabilidade; comparar licenças, WASM, offline, determinismo, tamanho e integração em spike antes de escolher). Não implementar um motor físico geral do zero sem justificativa. Não confundir skinning procedural com IA treinada.
8. API de comandos única, schema versionado, migração não destrutiva, IDs estáveis, autosave e recuperação. Diagnóstico com código estável e detalhes; nenhuma reparação silenciosa.
9. Testes de unidade + propriedade + integração + replay + navegador + visual + exportação. Seeds e dados negativos preservados. Testes não devem ser relaxados apenas para passar.
10. Fases pequenas, branch/checkpoint por alteração, revisão diff e rollback. A cada fase, teste de ponta a ponta e comparação com baseline. Publicar evidência real e declarar pendências.

## 4. Backlog de desenvolvimento (proposta ordenada; critérios de aceitação)
**P0 = integridade e estabilidade; P1 = fatia vertical; P2 = expansão; P3 = pesquisa.** Cada linha é uma entrega separável; dependências seguem a ordem por área e os gates abaixo. Sem prazo prometido: estimar após spikes e perfis medidos.

| ID | Prioridade | Entrega | Por quê / aceite verificável |
|---|---|---|---|
| F01 | P0 | Inventário de módulos e contratos | localizar duplicações; documentar dependências e limites reais |
| F02 | P0 | Primitivas canônicas indexadas | caixa/rampa/esfera/cone/cilindro fechados, sem triângulos degenerados; renderer usa as mesmas faces |
| F03 | P0 | Bounds e navegação compartilhados | mesh real, pose e yaw; comparação com vértices renderizados; folga conservadora |
| F04 | P0 | Unidades, eixos e tolerâncias | conversão idempotente; regressão em tamanhos .02–1000 u |
| F05 | P0 | Classificação de collider | sólido/sensor/decoração/proxy; auditoria explicita aproximação |
| F06 | P0 | Transações e erros tipados | falha não altera estado nem histórico; código do erro e IDs de objetos |
| F07 | P0 | Importação/scene replacement controlados | auditoria de entrada, quarentena de legado; não perder arquivo original |
| F08 | P0 | Migrações versionadas | round-trip versões anteriores e desconhecidas; fixture por schema |
| F09 | P0 | Histórico incremental | limites de memória medidos; desfazer/refazer multi-nível; recuperação |
| F10 | P0 | Refatorar editor por bancada | extração sem mudança funcional; testes DOM existentes passam |
| G01 | P0 | BVH de triângulos e cache invalidado | comparar resultado com brute force em malhas pequenas; medir 2k/8k faces |
| G02 | P0 | Predicados de interseção robustos | coplanares, tangências, triângulos cruzados, arestas e vértices compartilhados; corpus negativo |
| G03 | P0 | Volume e topologia por componente | casca externa, cavidade, orientação e inclusão; exemplos válidos e inválidos |
| G04 | P0 | Sweeps translação/yaw/escala | identificar colisões entre endpoints; indeterminado explícito |
| G05 | P1 | CCD deformável | testar trajetórias de vértices/triângulos, com orçamento; sem prometer exatidão até validar |
| G06 | P1 | Fechamento de buracos controlado | apenas contornos simples elegíveis; revisão e rollback |
| G07 | P1 | Booleanas robustas | união/interseção/diferença de sólidos; volume e manifold verificados |
| G08 | P1 | Extrusão, chanfro e espelho por região | conservar vizinhança, sem auto-interseção; malhas abertas só se modo superfície |
| G09 | P1 | Gizmos XYZ/rotação/escala | preview e commit usam mesma validação; ESC cancela |
| G10 | P2 | UV, retopologia e LOD | preservar silhueta, materiais e pesos; métricas de erro |
| G11 | P2 | Conectores/encaixes físicos | testar tolerância de contato, folga e colisão orbital |
| P01 | P0 | Spike motor físico existente | benchmark comparativo de soluções locais, licença e dependências; ADR de decisão |
| P02 | P0 | Broad phase dinâmica | índice espacial; medir 50/200/500 entidades; sem pares omitidos |
| P03 | P0 | Passo fixo e replay | entradas com tick, seed e hash de estado; repetição determinística no mesmo ambiente |
| P04 | P1 | Solver de contato e manifolds | repouso estável, empilhamento, atrito, restitution, resposta a massa |
| P05 | P1 | Forma física convexa/côncava | collider composto, malha estática e primitives; discrepâncias explicitadas |
| P06 | P1 | CCD rígido e suporte | objeto rápido não atravessa parede fina; caixa não flutua em rampa |
| P07 | P1 | Centro de massa e inércia | cubo analítico e distribuição assimétrica; unidades |
| P08 | P2 | Juntas e restrições | dobradiça/slider/fixo com limite, torque e estabilidade |
| P09 | P2 | Materiais deformáveis | separar elástico, tecido e rígido; testes de energia e volume |
| P10 | P3 | Fratura e resistência | modelo físico documentado; não confundir efeito visual com simulação |
| A01 | P0 | Validar pipeline de pose e eventos | evento só se pose correspondente aceita; timeout e motivo de bloqueio |
| A02 | P1 | Limites articulares e referência anatômica | profiles ajustáveis; movimentos extremos rejeitados sem destruir pose |
| A03 | P1 | Preservação de volume | medir volume por pose e região; comparar LBS vs dual quaternion/corretivos |
| A04 | P1 | IK com restrições | mão/pé, pole vector, orientação e alvos simultâneos; residual medido |
| A05 | P1 | Contato de pés e root motion | chão plano e rampa; deslizamento e penetração medidos |
| A06 | P1 | Auto-rig e pesos melhores | importar corpo humanoide, guias ajustáveis e comparação com rig de referência |
| A07 | P1 | Pincel contínuo e mapa de pesos | seleção visível, simetria, normalização e uma transação por traço |
| A08 | P1 | Timeline e interpolação | múltiplas trilhas, easing, quaternions, transições sem saltos |
| A09 | P1 | Biblioteca reutilizável de ações | locomover, alcançar, carregar, interação; metadados, requisitos, eventos |
| A10 | P2 | Import/export glTF/GLB com skin e animação | round-trip de geometria, joints, weights, clips, materiais |
| A11 | P2 | Rig customizado e dedos | hierarquia editável, compatibilidade com rigs legados, gestos |
| A12 | P2 | Expressões faciais e morph targets | nomes, pesos, limites e inspeção visual |
| A13 | P3 | Motion capture e aprendizado | dados autorizados, baseline, holdout, erro de contato; rotular procedimento vs treino |
| N01 | P0 | Navegação com geometria canônica | evitar discrepância de limites e grupos; testar obstáculos reais |
| N02 | P1 | A* com heap e cache | custo menor, orçamento de planejamento, determinismo |
| N03 | P1 | Grafo/navmesh e altura | rampas, escadas e pisos distintos; sem atravessar tetos |
| N04 | P1 | Steering e replanejamento | obstáculos dinâmicos, parada e recuperação; sem travar indefinidamente |
| N05 | P1 | Máquina de objetivos | precondições, sucesso, falha, timeout, interrupção e retorno |
| N06 | P1 | Grafo visual de comportamento | sequência/seletor/condição/ação; validação de ciclos e preview de execução |
| N07 | P1 | Inventário e interação | alcance, visibilidade, posse exclusiva; ações por evento |
| N08 | P2 | Comportamentos reutilizáveis | patrulha, coleta, entrega, cooperação e competição virtual; biblioteca editável |
| N09 | P2 | Coordenação de múltiplos NPCs | reservas de recursos e evitar impasses; cenário de 10/25/50 atores |
| N10 | P2 | Debug de decisões | caminho, objetivo, condição, motivo de falha e replay |
| R01 | P0 | Separar mesh visual/collider e LOD | LOD nunca altera física nem lógica do jogo |
| R02 | P1 | Pipeline de materiais consistente | albedo linear/sRGB, normals, roughness, metal, AO e UV |
| R03 | P1 | Render cache e instancing | perfil CPU/GPU, upload apenas quando necessário |
| R04 | P1 | Luz e sombras estáveis | comparar cenas referência, sem regressão de materiais |
| R05 | P2 | Painter e material por nós | máscaras, UV, histórico, export textura; evitar acoplar ao render loop |
| R06 | P2 | Pipeline offline Blender | export de rig e poses reais; comparações e tolerância de geometria |
| R07 | P2 | Orçamento dos 10 níveis | perfis realmente distintos, fallback e métricas FPS/VRAM |
| R08 | P3 | GI/reflexos/produção cinematográfica | benchmarking e referências; não vender como ray tracing em tempo real sem evidência |
| U01 | P0 | Diagnóstico no editor | resultado detalhado por entidade, seleção da falha e export de relatório |
| U02 | P1 | UX de fluxo vertical | criar→importar→rig→ação→objetivo→play→salvar, com tutoriais contextuais |
| U03 | P1 | Acessibilidade e atalhos | teclado, foco, rótulos, contraste e sem perda de dados |
| U04 | P1 | Autosave, backup e recuperação | teste de falha de energia simulada e arquivo corrompido |
| U05 | P2 | Biblioteca de assets e prefabs | busca, dependências, versões, licença e deduplicação |
| U06 | P2 | Extensões com contrato | API de comandos e sandbox de importação; não executar código arbitrário de asset |
| I01 | P1 | Contrato de importação | OBJ/glTF; tamanho, malformed inputs, path traversal e relatórios |
| I02 | P1 | Exportação interoperável | round-trip em Blender, eixo e escala, materiais e animação |
| I03 | P2 | XODÓ e VS Code | testes de contrato por versão; declarar features não suportadas |
| I04 | P2 | Instaladores | builds Windows/macOS/Linux; smoke install/offline, ícone e desinstalação preservando dados |
| I05 | P2 | Runtime exportável | projeto executável sem editor, assets empacotados e savegame |
| T01 | P0 | Fixtures de bugs reais | manter humanoide de oito cascas, barra rotativa, rampa e OBJ defeituoso |
| T02 | P0 | Testes de propriedade | seeds, metamorfismo (espelho duas vezes, translação, escala), invariantes |
| T03 | P0 | Perfil e orçamento | mediana/p95, memória, FPS, tempo de colisão e contagem de pares |
| T04 | P0 | CI por camadas | unit rápido, integration, visual, nightly de stress quando configurado; falha bloqueia release |
| T05 | P1 | 30 jogos como regressões | vitória/derrota reais, obstáculos, objetivos, salvar e restaurar |
| T06 | P1 | Matriz import/export | assets de referência e versões; sem inventar testes externos |
| T07 | P1 | Matriz visual | capturas reais por câmera e nível, comparação com tolerância |
| T08 | P1 | Teste de experiência completa | fluxo vertical no Chromium e desktop, sem edição JSON obrigatória |
| T09 | P2 | Teste em hardware real | Windows GPU 12 GB/RAM 32 GB como alvo, Linux/macOS separados; registrar driver |
| T10 | P2 | Release auditável | versão, changelog, hashes, evidência, rollback e limitações |
| T11 | P3 | Fuzzing prolongado | corpus persistente de falhas, minimizar reproduções, sem métricas fictícias |

## 5. Sequenciamento e portões de qualidade
- **Gate A — Fundação:** F01–F07, G01–G04, P01–P03, N01, A01, R01, U01, T01–T04. Nenhuma expansão de animação/anatomia antes de geometria, colisão e replay coerentes. A aprovação exige testes de geometria contra renderer, contatos e trajetórias e regressões de todas as 45 cenas. 
- **Gate B — Fatia vertical:** corpo importável com rig, movimento válido, objetivo de coleta, navegação e contato com objetos, save/reload, simulação isolada. A02–A09, G05–G09, P04–P07, N02–N07, U02–U04, I01–I02. Aprovar laboratório com NPC e 1 minijogo ponta a ponta; repetir em 3 cenários.
- **Gate C — Produção:** ampliar os 30 minijogos, materiais, animação, navegação, editor e export. R02–R07, A10–A12, N08–N10, G10–G11, U05–U06, I03–I05, T05–T10. Sem lançamento sem instalador real verificado.
- **Gate D — Pesquisa:** física deformável, fraturas, captura de movimento e aprendizado, render avançado. Experimentos isolados, resultados mensurados e opt-in. Não substituir versões aprovadas.
- Paralelismo permitido entre tarefas independentes após contratos; alterações no núcleo não devem concorrer no mesmo arquivo sem integração e revisão. Priorizar risco × impacto × dependência antes de novas features.

## 6. Plano de testes e métricas
| Camada | Procedimento | Aceitação inicial proposta |
|---|---|---|
| Geometria | primitiva canônica, manifold, volume, faces, bounds vs render | zero degeneração/índices inválidos nas primitivas; zero divergência nos vértices equivalentes |
| Colisão | pares convexos, contatos, trajetória com endpoints livres, sólidos aninhados e casos indeterminados | casos de referência passam; nenhum indeterminado contabilizado como livre |
| Física | queda, parede fina, rampa, plataforma, empilhamento | invariantes e tolerância documentada; medir deriva, penetração e estabilidade |
| Rig | 4 membros, 10 clips, múltiplas proporções, poses extremas | matriz de erro IK, volume, auto-interseções e eventos; rejeição explícita de inválidos |
| NPC | rota bloqueada/desbloqueada, objetivo inexistente, posse exclusiva, timeout | sucesso/falha explícitos; nenhum atravessamento confirmado |
| Persistência | save/reopen, undo/redo, falha de comando, migração | dados e histórico restaurados; original preservado |
| Desempenho | 50/200/500 objetos; 1/10/25 atores; 2k/8k triângulos | medir p50/p95, memória e FPS; estabelecer orçamento após baseline; alvo inicial 60 FPS desktop simples, mínimo 30 em cenas-alvo, não alegação de resultado |
| Visual | capturas reais (antes/depois, 3 ângulos), WebGL e fallback | sem diferença inexplicada; análise de imagem e dados exportados |
| Interoperabilidade | GLB/Blender/XODÓ, instaladores | round-trip e smoke test no ambiente real; declarar não testados |
| Regressão | 45 cenas e 30 jogos; fixtures de falhas e seeds | zero falhas no conjunto aprovado; registrar qualquer quebra de compatibilidade |

## 7. Primeira aplicação após planejamento
Implementar F02/F03 (primitivas e limites compartilhados) porque resolve uma duplicação fundamental e reduz risco em todas as ferramentas posteriores. O diagnóstico concreto é que renderer gera cone com tampa superior degenerada, esfera com polos duplicados e rampa com triângulos colapsados; a colisão usa outra malha e runtime/nav usam dimensões nominais. A solução inicial não troca o motor inteiro: biblioteca canônica de primitivas, mesmo contrato no renderer e SAT, bounds reais no runtime e navegação, provas de geometria e regressão. F01 é este documento. F02/F03 só serão marcados aprovados após testes, e F03 permanece parcial para terrenos/poses dinâmicas. Não aumentar a complexidade de comportamentos ou anatomia nesta entrega.

## 8. Governança
Cada entrega registra commit, arquivos, testes executados, resultados, defeitos encontrados, limites, decisão e próximo passo. Usar etiquetas **planejado**, **implementado**, **teste de núcleo aprovado**, **homologado visualmente**, **experimental**, **bloqueado**. Uma etapa aprovada não certifica o conjunto inteiro. Sem treinamento inventado, sem captura esquemática apresentada como print, sem promessa de execução assíncrona. Próximo relatório deve vincular cada mudança a um ID do backlog.

## 9. Registro de execução — incremento F02/F03
- **F01:** documento publicado em 6667e9c4fd713c847472a731b34d4321f51a5d24.
- **F02 implementado:** src/geometry.js, primitivas indexadas canônicas com polos únicos, caixa e rampa fechadas. O renderer usa as mesmas faces; SAT reutiliza caixa/slab/rampa; curvas continuam com proxies AABB conservadores, não collider curvo exato. Mesh.box devolve cópia editável. LOD altera tesselação visual sem alterar os bounds físicos.
- **F03/N01 parcial:** limites de malha e pose compartilham transformações com o renderer; runtime usa cache de vértices de repouso/deformados e yaw, sob contrato de geometria autoral imutável durante simulação; navegação usa limites reais dos obstáculos, inclui sólidos no mesmo grupo, mantém margem conservadora horizontal. Terreno complexo e solver de apoio continuam pendentes.
- **Testes executados diretamente:** 6 testes de contrato passaram, incluindo 30 combinações de forma/resolução e comparação de triângulos reais do renderer. Auditoria de 45 cenas geradas passou sem alertas detectados. GitHub Actions 49554454432: 135/135, zero falhas (antes do refinamento de cache e teste adicional). A auditoria anterior de topologia 49486012479 foi aprovada. Teste adicional do cache passou diretamente, e CI final 49555126287 confirmou 136/136, zero falhas. Auditoria Chromium 49555126347 aprovada: 30 combinações de forma/resolução sem triângulos degenerados, zero alertas na cena, capturas reais e relatório no artefato 16887540932. F02 homologado neste escopo; F03/N01 parcial.
- **Perfil exploratório:** uma cena sem renderização com humanoide unificado, animação automática de caminhada, um obstáculo distante e 120 chamadas a step(1/60), avançando 2 segundos de simulação. Ambiente JS desta sessão, uma medição por variante, excluindo create. Antes do cache refinado: 14.636 ms; após: 9.149 ms (redução observada de 37,5%); segundo trecho de 120 frames com cache aquecido: 10 ms. Posição final após 2 s = x 4 u nas duas variantes; diferença máxima entre bounds em cache e bounds recalculados = 0 na amostra final. Não é benchmark de FPS, GPU ou hardware do usuário. O custo de validar novas poses continua alto; a enorme diferença frio/quente indica necessidade de isolar skinning, interseção e alocação em T03/G01 antes de aumentar a quantidade de NPCs.
- **Decisão para o próximo incremento:** G01/T03 (BVH e baseline repetível), F06/F07 (transações e diagnóstico), A01 (estado/eventos de pose rejeitada). Não acrescentar dedos, novos clipes ou física avançada enquanto o custo de validação de poses frias não estiver medido e controlado. Avaliar biblioteca física P01 em spike isolado. Nenhum Gate completo ainda homologado.

## 10. Execução da fundação — G01, A01, F06/F07, U01, P03 e T03
- G01: BVH de triângulos com folhas de até oito faces, refit dos limites a cada consulta, reconstrução quando muda quantidade/referência de faces, normais calculadas uma vez por consulta. A varredura original permanece disponível como referência independente de broad phase. O conjunto completo de pares foi comparado contra enumeração exaustiva em 20 sementes de 30 triângulos e em três poses humanoides; a mesma narrow phase aproximada é usada como referência, portanto não constitui prova matemática de todos os cruzamentos. Teste adicional de refit após mudança de pose/topologia. O algoritmo continua sem CCD deformável exato.
- A01: validação de marcadores no instante exato em vez da amostra visual anterior (24 Hz); eventos rejeitados são registrados e não emitidos, ações play com pose rejeitada terminam em falha explícita e não sucesso. O teste inicialmente falhou porque uma ação concluída reiniciava o clipe personalizado e emitia o marcador duas vezes; correção ad4f00405019ce37c1944c43d25d7e2095e23b0e e nova execução aprovada. Ainda não há garantia contínua entre amostras, nem timeout universal de objetivos.
- F06: erros estruturados de solidez com código e IDs das entidades, sem consumir histórico quando a edição é rejeitada. Não é ainda um barramento único de todos os comandos.
- F07/U01: auditoria de todos os níveis na importação, relatório JSON exportável e indicação de irregularidades sem reparar silenciosamente. Transição a nível inválido é atômica: mantém o runtime anterior, registra LEVEL_TRANSITION_REJECTED e bloqueia a repetição da transição durante aquela simulação. A abertura de arquivos legados continua permitida para reparação. Não é quarentena universal de todos os assets.
- P03: replay de uma cena a 120 ticks/s, entradas compactadas, hashes de estado não criptográficos, checkpoints e localização da primeira divergência. Verificado no mesmo ambiente; ainda não é gravação do jogador na interface, replay multi-nível ou garantia cross-platform.
- T03: script scripts/benchmark-foundation.cjs com p50/p95, casos frios/refit e referência anterior, até 8192 faces. Três repetições diretamente na sessão JS (relógio ms, CPU apenas, não hardware de produção): repouso 432→184 ms (refit), aceno 425→184 ms, esfera 239→95 ms, grade 8192 faces 1611→721 ms. Pose inválida 22→51 ms, piora na saída antecipada; manter como risco e investigar ordenação de consultas. Cold BVH 238/231/126/818 ms respectivamente; ainda acima do orçamento interativo para validação de poses inéditas. A grade é uma superfície aberta de estresse, não um sólido. O workflow foundation-proof.yml executa cinco repetições em Node e prova o editor.
- Validação direta: 11 novos testes aprovados após a correção de emissão duplicada. CI 49572290222: 147/147, zero falhas e zero ignorados, incluindo 136 regressões anteriores. A execução intermediária 49571353413 teve 142/143 por duplicação de evento; 49571479996 aprovou 143/143 após correção. Auditoria de navegador 49572290156 aprovada: relatório de dois níveis, exportação JSON, falha de ação inválida e cena autoral intacta. Artefato 16895928447 contém prints reais, relatório e benchmark Node com cinco repetições. O Gate A ainda não foi integralmente concluído.

## 11. Incremento R02/R07 — integridade de texturas
Causa reproduzível: escolher N4 sem mapas carregados usava um efeito procedural simples, não um normal map. Implementado motor local de oito receitas com albedo, normal derivada de altura, roughness, metallic, AO e height, semente persistente, carregamento automático no WebGL e exportação PNG. N6 ativa segunda frequência normal; N7 camada real; N8–10 declarados offline. Auditoria por material e entidade verifica canais/resolução e controles ativos; não certifica realismo artístico. O contrato de utilização por outras IAs está em docs/TEXTURAS_10_NIVEIS.md. 155/155 testes em 49578318864; nove pacotes / 54 PNGs exportados e validados por hash e dimensão no artefato parcial 16898768209. A primeira prova de dez níveis falhou porque os botões de auditoria estavam apenas em Ambientes; corrigido na Qualidade em cf9c137. Nova auditoria 49578897566 aprovada: 155/155 testes, dez níveis capturados, diferenças de pixels verificadas, nove pacotes exportados, integridade de geometria preservada e sintaxe do bridge Blender validada. Artefato 16898433437. R06 parcial: exportação Blender reconhece semente, opção de geração local e protege sólidos físicos de deslocamento visual; render offline ainda não homologado. Pendências: UVs autorais/triplanar, qualidade artística dos materiais, biblioteca de scans, geração assíncrona/cache persistente, HDRI e bake. Não equivale a Gate C concluído.

## Incremento — mundos 1D/2D e atmosfera (T05/R04)
[Pesquisa, matriz de mecânicas e limites](docs/MUNDOS_E_ATMOSFERA.md). Oito modelos independentes com runtime 120 Hz, Canvas, parâmetros e JSON, projetos individuais em assets/templates, biblioteca modelos.html aberta pela bancada Estilos de jogos. Os 30 exemplos 3D originais são preservados. Atmosfera WebGL opcional: partículas decorativas com profundidade, reflexão analítica céu/chão e bruma. CI 49584741834 e prova Chromium 49584867853 aprovados (166/166); artefato 16901198457. Editor 2D livre e física de juntas, SSR/HDRI/GI e volumetria ainda pendentes. Desktop configurado para janela local separada, sem homologação de instalador nesta rodada.

## Incremento — editor de mapas, transmissão e duas novas famílias
- O schema existente studio.games.template/1 admite layout opcional nos modelos line, platform e maze. Objetos retangulares validados dentro do território, sem sobreposição de sólidos, spawn, itens e saída; o eixo Y de line permanece fixo. O editor visual seleciona por clique ou lista, move, redimensiona, adiciona/remove obstáculos e itens, mantém histórico de até 40 edições e exporta JSON. A alteração não modifica a base. Para editar, reinicie a prévia; a simulação pausada não é o documento autoral. Não garante que um layout arbitrário seja solucionável, nem é editor de sprites/tiles completo.
- Engrenagens: configuração opcional transmission (quatro contagens de dentes 8–24, torque ideal de entrada, carga resistente, eficiência por acoplamento). Relações de velocidade e sentido são calculadas pela cadeia; carga acima do torque disponível bloqueia a transmissão. Renderização com raios proporcionais. Modelo idealizado, não solver de dentes, inércia ou torque dinâmico em unidades calibradas.
- Terraços do cristal (2.5D): projeção isométrica com grade de alturas, degraus de no máximo um nível, coleta e saída. Circuito de precisão (2D): aceleração, arrasto, freio, limites sólidos e quatro checkpoints mais retorno à largada. Dois arquivos-base adicionados em assets/templates. Total: 10 modelos independentes e 30 cenários 3D preservados. As duas novas famílias têm mecânicas básicas, não editor livre de pistas/terraços.
- Atmosfera: a prova visual anterior 49585716038 falhou na espera fixa de vitória da linha, não chegou à atmosfera. Corrigida a espera pelo estado real; 49593541695 aprovada, incluindo edição/rejeição/undo/redo de mapa e efeitos isolados. Artefato 16906980353: diferença média absoluta RGB (escala 0–255) combinada 1.70330; partículas .07026, reflexão .05655, bruma 1.62263. São diferenças mensuráveis, não métrica de realismo. As partículas agora respondem à cor/intensidade/alcance de luzes; não há certificação isolada da contribuição da luz nas partículas. N4 com atmosfera habilita luzes pontuais e bruma nas superfícies mapeadas, preservando o comportamento de N4 legado sem atmosfera. Reflexo ambiental permanece N5+. Sem SSR, GI, HDRI ou névoa volumétrica real.
- 174/174 testes aprovados no núcleo 49594502217 (oito novos testes após 166), incluindo vitórias por entradas reais nos dez modelos, mapa editado, invariantes 1D e sólidos, relação de transmissão/carga, restrição de altura e freio, N4 com atmosfera. A prova de navegador 49594610930 contempla os dez modelos e a interface de transmissão; registrar apenas resultado confirmado. Desktop não homologado nesta rodada.
- Próximas pendências: edição de layout para as demais famílias, editor de tiles/sprites e regras, plataforma com scrolling, balística com corpos rígidos, transmissão com restrições e torque dinâmico, mistério com dedução e inventário, estratégia/economia, RPG, simulação, reflexão local e luz volumétrica. Não significa conclusão dos gates do Plano Diretor.

## Incremento — estratégia, produção, RPG e regras declarativas
- A auditoria anterior 49594610930 foi aprovada: 174 testes, dez modelos capturados, mapa e transmissão editáveis, efeitos atmosféricos isolados. Artefato 16906701648.
- Três modelos novos: Colônia de fronteira (economia por turnos, construção, defesa e integridade); Fábrica de circuitos (compra, transformação, capacidade de estoque, entrega e caixa); O selo do guardião (diálogo por interação, missão condicionada, inventário e portal). Arquivos-base em assets/templates. Total: 13 modelos independentes e 30 cenários 3D preservados.
- Editor de regras sem código: até 24 regras por projeto, condições de tempo de simulação, score ou bônus, efeitos de mensagem, bônus separado do score e derrota. Cada ID dispara uma vez por partida, na ordem declarada; condições >=, avaliadas depois da mecânica principal enquanto status=playing. Uma vitória/derrota nativa tem prioridade no mesmo tick. Não executa JS arbitrário, não altera collider, não concede vitória nem substitui a mecânica nativa. Regras persistem no JSON opcional, compatíveis com projetos anteriores. Reiniciar limpa estado de execução, não as regras autorais.
- 25 testes direcionados passaram diretamente na sessão; seis novos testes após 174, incluindo vitórias reais em estratégia, produção e RPG, pré-condições econômicas e de missão e regras temporizadas. Núcleo 49598717355 aprovado. Auditoria de navegador ampliada 49598833395 deve ser confirmada pelo resultado efetivo. Limites: RPG com uma missão, estratégia por turnos sem unidades móveis, fábrica de uma etapa; editor de regras ainda não é grafo visual completo, não possui variáveis arbitrárias nem combinadores booleanos. Sem alterações adicionais no motor gráfico nesta rodada.
