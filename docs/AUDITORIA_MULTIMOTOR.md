# Studio Games 0.4 — revisão multidisciplinar e plano de evolução
Data: 2026-12-14. Base auditada: b44a6a9111c6a0eed67de9f636ac89b1036ae2f6. Revisão por perspectivas técnicas simuladas, não consulta a profissionais externos.
## Diagnóstico do código
| Perspectiva | Evidência | Prioridade / ação |
|---|---|---|
| Arquitetura de engine | project.js tem um único documento com entidades, atores e clipes | P0: modelos reutilizáveis implementados; próximo: projeto > cenas > entidades > componentes e referências estáveis |
| Game design | scenes.js tem 10 gêneros, apenas 3 cenas diferenciadas; corrida não dirige veículos e plataforma não pula | P0: protótipos com objetivos, vitória/derrota, HUD e controles específicos |
| IA de NPC | runtime.js percorre transições ordenadas, sem pathfinding, sensores ou memória | P0: auto-transição mascarava regras; far sem jogador ativava; corrigidos. Próximo: A*, percepção, decisão e rastreamento de cada transição |
| Física | AABB, força gravitacional, massa sem impulso real, clipes atravessam sólidos | P0: separar sensores, cinemática e solver; testar CCD, contatos e terreno |
| Arte 2D/3D | renderer.js reconstrói geometria a cada quadro; primitivas; picking por centro | P1: cache, picking por raio, sprites, tilemaps, GLB/glTF, materiais e rig |
| UX de ferramentas | 11 bancadas editam documento comum; formulários JSON para regras e clipes | P1: biblioteca integrada agora; gizmos, múltipla seleção, timeline e editor de nós visual |
| QA e distribuição | testes de núcleo e configuração Electron, sem release homologada | P0: testes de integração de navegador, screenshot real, build nativo, recuperação de autosave |
## Ateliês e contratos propostos
Um núcleo de dados compartilhado, sem replicar entidades entre mesas. Cada mesa registra comandos validados, reversíveis, e lê o mesmo projeto. O runtime recebe uma cópia; nenhum jogo deve escrever no editor enquanto roda.
- Projeto/cenas: múltiplos níveis, transições, referências, manifesto e migração.
- Mundos/ambientes: terreno, tilemap, iluminação, clima, água, materiais.
- Modelos/itens/veículos: biblioteca, GLB, colisores, inventário, encaixes, parâmetros.
- Personagens: sprites, malha, esqueleto, IK, estados e atributos.
- NPCs: sensores, navegação, FSM, árvore de comportamento, memória e diagnóstico.
- Regras: evento → condições → ações; tipos explícitos, limites de execução; sem eval de arquivos.
- Animação: timeline, clipes, curvas, eventos e blends.
- Física: colisão 2D/3D, camadas, massa, atrito, juntas e CCD.
- UI/HUD, áudio, partículas/VFX, câmera, missões e narrativa: novas bancadas planejadas.
- Testes/build: play, pause, step, logs, testes por gênero, pacote de jogo independente do editor.
## Estratégia multi-estilo e multi-tecnologia
Separar gênero de tecnologia de renderização. Um RPG pode ser 2D, isométrico ou 3D; um jogo de cartas não deve depender da gravidade 3D. Usar contratos de entrada, atualização, desenho, colisão e exportação. Inicialmente manter JavaScript e WebGL/Canvas locais. Estudar adaptadores 2D (sprites/tilemaps), 3D (glTF + renderizador e física consolidados), e exportação Godot/Unity por formatos documentados, sem prometer compatibilidade automática de scripts ou assets. Multiplayer, VR e consoles ficam fora do MVP.
## Critérios de entrega jogável
Plataforma: salto, colisão e checkpoint. Corrida: aceleração, direção, voltas e cronômetro. RPG: diálogo, missão e inventário. FPS: câmera e alvos simulados. Puzzle: regras, reinício e vitória. Estratégia: seleção e ordens. Simulação: economia e tempo. Sobrevivência: recursos e necessidades. Sci-fi/aventura: objetivos, interação e transição de cenas. Cada exemplo precisa ter início, loop e fim, sem ser mera troca de rótulo.
## Incremento aplicado
Biblioteca persistida em prefabs opcional no schema /1; captura seleção ou grupo inteiro, desloca rotas e clipes, remapeia IDs de entidades e grupos ao inserir. Rejeita duplicação de jogador e conflitos. Cópias independentes; sem atualização vinculada. Exportação XODÓ segue parcial. Regras corrigidas para auto-transições e ausência de jogador. Testes específicos adicionados; homologação visual ainda pendente.
## Referências técnicas consultadas
- Unity: https://docs.unity.com/en-us/engine/6000.5/manual/get-started/first-time-user/key-concepts — objetos, componentes, assets.
- Godot: https://docs.godotengine.org/en/stable/tutorials/scripting/nodes_and_scene_instances.html — árvores, cenas e reutilização.
- Unreal: https://dev.epicgames.com/documentation/en-us/unreal-engine/gameplay-framework-quick-reference-in-unreal-engine — separar regras, estado e atores.
