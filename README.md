# Studio Games — Oficina universal de criação de jogos

**Idealização: Douglas Corrêa Cavasso. Versão 0.4.0 • fundação independente.**

Uma aplicação única, com ateliês independentes que trabalham no mesmo projeto. Construída do zero a partir da especificação Studio Games 0.2 e dos contratos e ideias de outros projetos, principalmente Studio XODÓ. Nenhum repositório original foi alterado.

## Começar
- Baixe o código ZIP pelo GitHub e extraia a pasta inteira.
- Abra `oficina.html` ou `ABRIR_OFICINA.bat` no Windows. Não precisa de servidor ou internet para a oficina experimental.
- A tela inicial usa o Vale das sentinelas, com terreno, cidadela, veículos, NPCs e uma bancada de gravidade.
- Use a hierarquia para selecionar; arraste para orbitar; roda para zoom; Simular com WASD/setas ou botões de toque.
- Exporte o projeto completo em `workspace.studio-games.json`. A simulação é descartada ao parar; desfazer/refazer preserva até 40 operações em memória, incluindo mudanças de nível. Arquivos antigos de uma cena e XODÓ continuam importáveis.

## Ateliês disponíveis (primeiro incremento)
| Mesa | O que já existe |
|---|---|
| Projetos e cenas | Até 64 níveis, cena inicial, transições por tempo ou portal, histórico, importação e exportação do projeto inteiro |
| Mundos | território, composição, hierarquia, primitivas |
| Ambientes | bioma, terreno procedural, céu, luz |
| Itens e veículos | biblioteca inicial e grupos |
| Componentes | geometria básica, XYZ, dimensões, cor e propriedades |
| Personagens | perfil corporal simplificado e jogador |
| NPCs | múltiplos atores, rotas e máquina de estados |
| Regras | condições, transições ordenadas, console |
| Animação | clipes de posição e rotação por entidade/grupo, pausa |
| Gravidade | passo fixo, colisão AABB experimental, aceleração e restituição |
| Estilos | dez gêneros, quatro câmeras, cenários diferenciados |
| Biblioteca de modelos | Salvar seleção/grupo, duplicar com IDs próprios, preservar NPCs e clipes no JSON nativo |
| Visualizador | inspeção isolada de uma peça |

## Desenvolvimento
`npm test` (sem dependências).
`npm install` e `npm start` para candidato desktop. `npm run dist:win` gera candidato NSIS no Windows; `dist:linux` e `dist:mac` nas plataformas adequadas. Não há executável publicado nesta entrega.
`npm run build:plugin` prepara vscode/web; abra a pasta vscode/ no VS Code e use F5 para desenvolver a extensão. Comando **Studio Games: Abrir oficina**.
Os pacotes precisam de homologação nativa, assinatura, ícone de executável e política de atualização. Não publique como release estável até testar.

Veja [arquitetura, fontes, fluxo e limites](docs/ARQUITETURA.md) e [testes](tests/core.test.cjs). A renderização WebGL e a interface real ainda precisam de homologação. Não é um substituto completo de Unity, Godot ou Blender, não possui rig ou editor de malha avançado. Os gêneros são configurações de projeto, não jogos completos.

## Evolução 0.4
Veja [auditoria multidisciplinar e plano de evolução](docs/AUDITORIA_MULTIMOTOR.md). A biblioteca gera cópias independentes, não instâncias vinculadas a um recurso compartilhado. O gerenciamento de múltiplos níveis está integrado à oficina. O runtime agora inicia na cena ativa (Simular) ou na inicial (Projetos e cenas → Testar jogo da cena inicial), com transições por tempo e por proximidade. Ainda não há biblioteca global compartilhada entre cenas, GLB ou exportação de jogos completos. Para exportar no formato antigo, use Projetos e cenas → Exportar apenas cena atual. A homologação visual e nativa permanece pendente.

## Teste de fluxo entre níveis
Em Projetos e cenas, crie um segundo nível. Retorne ao primeiro, escolha o destino e adicione uma transição por tempo (mínimo 0,25 s) ou um portal XYZ com raio. O portal usa a posição do jogador e exige entrada na região; se nascer dentro dela, precisa sair e retornar. Teste a partir da cena inicial. As regras são avaliadas em ordem de criação, uma mudança por chamada de atualização. O destino começa com seus próprios objetos e relógio; ainda não existe persistência de inventário ou estado entre visitas nem marcador visual de portal. Parar restaura o editor. Remova transições antes de excluir níveis referenciados. O arquivo antigo de cena única continua importável.

## Revisão visual e capturas reais
As 13 bancadas foram organizadas em quatro grupos, com filtro por nome/descrição, contagem, destaque de seleção e guia introdutório por bancada. A cena fica no topo em telas estreitas. O workflow [Visual comparison](https://github.com/douglascorreacavasso/Studio-Games/actions/workflows/visual-comparison.yml) executa os testes e captura a página inicial e as 13 bancadas em 1440×1000 e 390×844, antes/depois (56 PNGs), com galeria HTML no artefato studio-games-before-after. A versão anterior é e634274f7008ed510d5aa8efb8e47d568454f3f6. As capturas são produzidas pelo navegador real, não são ilustrações. Execução local: instale Playwright Python, crie um worktree da versão anterior e use `python scripts/visual_compare.py --before /caminho/antes --after . --out visual-report`. A homologação depende dos resultados efetivos do workflow.

## Revisão do viewport 3D
A seleção pelo centro projetado foi substituída por interseção raio-triângulo com profundidade, inclusive oclusão pelo terreno. O objeto selecionado recebe uma caixa de contorno ciano. Focar seleção enquadra a entidade, Visão geral restaura a câmera. A malha estática é reutilizada enquanto o documento e o modo isolado permanecem iguais; durante a simulação, a geometria é reconstruída para refletir movimento. A seleção ainda não inclui manipuladores de transformação, e não é edição de vértices. O comparativo visual desta revisão usa a base 206d7d32579a541ed099d0fc8645b7707e68d728 e inclui 56 capturas padrão e duas de foco. A aprovação depende do workflow efetivamente executado.

## Manipulação XYZ
No modo de edição, selecione uma entidade e ative **Mover XYZ**. Arraste um eixo colorido (X vermelho, Y verde, Z azul); escolha encaixe livre, 0,1, 0,5 ou 1 unidade. A prévia é descartada ao pressionar Escape ou cancelar o ponteiro. Soltar confirma uma única operação reversível. Objetos agrupados deslocam-se juntos; origens, rotas de NPCs e quadros-chave dos clipes vinculados são transladados junto com as peças. A edição não impõe resolução de colisões durante o arraste; rotação e escala ainda usam os campos do inspetor. O gizmo é desativado em simulação e inspeção isolada. A comparação visual usa a revisão 1acccee802655f8b561ecc2e1aa349f10070bff5 e registra também o novo gizmo.

## Direção de arte e ponte Blender (experimental)
- Em **Ambientes**, escolha estilo artístico (básico, arcade, pintura estilizada, realismo procedural) e qualidade (baixa, média, alta, ultra, cinema). São dimensões independentes. O WebGL aplica padrões procedurais e altera a tesselação; cenas grandes limitam o número de segmentos. Não é PBR completo, não tem sombras físicas, texturas fotográficas, ray tracing ou HDRP. O fallback Canvas mantém geometria e cores, sem texturas procedurais.
- Em cada peça, **Aplicar material** define tipo (automático, sólido, pedra, madeira, metal, tecido, solo), escala, rugosidade e metalicidade. Os dois últimos parâmetros são destinados ao Blender. O formato antigo continua válido. Os mapas de corrida, plataforma, FPS, RPG/aventura, estratégia, simulação, sobrevivência, puzzle e sci-fi têm layouts distintos; RPG e aventura compartilham a aldeia. Não são jogos completos.
- Para produzir imagens e editar a cena com o Blender 4.2+, exporte o JSON do projeto, instale Blender separadamente e rode no terminal: `blender -b --python scripts/blender_bridge.py -- workspace.studio-games.json cena.blend --rig --physics --render cena.png`. No Windows, use o caminho completo de blender.exe se não estiver no PATH. Use `--level ID` para escolher nível; sem o parâmetro usa o ativo. A ponte gera materiais por nós, câmera, luzes, terreno, corpos rígidos opcionais e armaduras humanoides editáveis. Qualidade baixa/média/alta seleciona Eevee; ultra/cinema seleciona Cycles com denoise e até 3840 px. O cálculo usa Blender instalado, não cópia de seu motor. O rig ainda não está ligado a uma malha humana nem tem IK ou locomoção natural. A física e o render offline não substituem o runtime de jogos; clipes de grupos e IA não migram integralmente. Não há integração Unity, exportador de jogo ou render cinematográfico comprovado nesta etapa.
- Referências: Blender CLI https://docs.blender.org/manual/en/latest/advanced/command_line/render.html ; armaduras https://docs.blender.org/api/main/info_gotchas_armatures_and_bones.html ; Unity URP/HDRP https://docs.unity3d.com/es/current/Manual/render-pipelines.html .

## Biblioteca de texturas PBR — referência visual
A revisão introduz oito materiais CC0 catalogados do ambientCG, com instalação sob demanda em 1K, 2K ou 4K (PNG quando disponível; Fabric001 usa JPG). A biblioteca é externa ao JSON e não é incluída automaticamente no ZIP do código-fonte. Execute em Python 3.11+:

```bash
python scripts/texture_library.py --resolution 2
python scripts/texture_library.py --resolution 4 --asset Bricks099 --asset Planks011 --asset PaintedMetal015
```

O instalador preserva pacotes já presentes, normaliza os nomes dos mapas e registra a origem, resolução, licença e SHA-256 do ZIP. O diretório padrão é `assets/pbr/<ID>/<resolução>/`. Para uma comparação controlada, abra **Ambientes → Abrir laboratório PBR (nova cena)**. A cena tem parede com abertura real, caixa de tábuas e painel metálico; a cena anterior é preservada. Em Componentes, escolha um material no catálogo, selecione seus arquivos albedo, normal (OpenGL), roughness e, se existirem, metallic e ao; clique Carregar mapas PBR, depois Aplicar material. Os mapas ficam disponíveis a todas as peças com o mesmo ID na sessão. O ID é persistido no JSON, não os pixels; ao reabrir, carregue novamente os arquivos para prévia. O WebGL limita os mapas a 1024 px por canal e oito materiais simultâneos, usa mipmaps, UV planar no espaço do objeto e iluminação direta GGX aproximada. Não é equivalente a HDRP: não há reflexos de ambiente HDR, sombras físicas completas, deslocamento real, streaming nem UV de malhas orgânicas.

Para render offline use Blender com o conjunto instalado e resolução estrita:
```bash
blender -b --python scripts/blender_bridge.py -- workspace.studio-games.json cena.blend --texture-resolution 4096 --strict-textures --render cena.png
```
Albedo sRGB; mapas técnicos Non-Color; NormalGL ligado ao nó Normal Map, rugosidade e metalicidade ligadas ao Principled, altura ligada a Bump. AO fica disponível como mapa independente para exportação; não se multiplica automaticamente sobre o albedo do Blender. Texturas empacotadas no .blend. A opção estrita impede fallback silencioso para material procedural. A qualidade da malha, iluminação, escala de UV e direção artística continuam determinantes; o laboratório não é reprodução da fotografia de referência. As texturas de 4K são baixadas separadamente, não alegamos que todos os pacotes já foram instalados.
Fonte de materiais: https://ambientcg.com/ (CC0). Teste visual automatizado: https://github.com/douglascorreacavasso/Studio-Games/actions/workflows/pbr-reference.yml .

## Ateliê Malhas e qualidade — dez níveis de produção
Abra **Malhas e qualidade**, escolha o nível e aplique. O perfil é salvo por cena; o estilo artístico continua independente. **Criar exemplo comparável (nova cena)** preserva o projeto e abre o mesmo corredor com arcos de geometria indexada, pedra, madeira e metal, com enquadramento interno. Carregue os mapas reais na bancada Componentes conforme as instruções PBR anteriores. A troca de nível não elimina materiais ou malhas.
| Nível | Efeito existente | Ferramentas ou etapas ainda pendentes |
|---|---|---|
| 1 | Cor base e luz simples, sem amostrar mapas | — |
| 2 | Albedo, viés de mipmap para aspecto de baixa resolução | Seleção física de resolução por nível |
| 3 | Albedo repetido, controle UV e mipmaps | Lightmap baked, filtro anisotrópico configurável |
| 4 | Normal map, edição de vértices e subdivisão | LOD geométrico automático, unwrap orgânico |
| 5 | Cinco canais PBR e controle de luz | HDRI, reflexos e sombras avançados no WebGL |
| 6 | Micro-normal procedural via Blender | Decals, pintura de máscaras e SSAO |
| 7 | Blend procedural de cor por máscara via Blender | Vertex paint, triplanar e mistura de materiais completos |
| 8 | Subdivisão e deslocamento de vértices via Blender com height | POM, tesselação em tempo real |
| 9 | Cycles, DOF e lente configuráveis | Pipeline de fotogrametria, 8K verificado, streaming e RT em jogo |
| 10 | Cycles com amostras configuráveis e receitas anteriores | Bake high→low, geometria virtual e qualidade cinematográfica validada |
O editor conserva a mesma prévia PBR de níveis 5–10; os recursos adicionais são exportados ao Blender. O viés de mipmaps nos níveis 2–3 não equivale a reduzir a memória ocupada: as imagens carregadas continuam até 1K. As resoluções da referência são metas, não garantias de qualidade ou desempenho. A biblioteca já existente oferece instalação até 4K; 8K permanece alvo futuro. As configurações são cumulativas: repetição UV, intensidade normal, luz, microdetalhe, blend, deslocamento, subdivisão, abertura, lente e amostras. A edição de topologia usa malhas indexadas (até 4096 vértices/8192 triângulos por objeto; 100 mil triângulos personalizados por cena), conversão de caixa/laje, subdivisão compartilhando arestas e deslocamento numérico de vértices; a seleção de vértices ainda não é gráfica. As colisões permanecem aproximadas por AABB. O Blender usa modificadores não destrutivos; o deslocamento é limitado pela espessura do objeto e orçamento de faces, podendo exigir UVs melhores para evitar emendas. Não há promessa de equivalência Unity HDRP ou Arcane. A ponte usa Blender instalado separadamente e exporta um .blend editável. Testes: `npm test`, workflow `quality-levels.yml` para capturas dos dez perfis e verificação da estrutura Blender.

## Galeria de 30 mini-jogos — auditoria
Em Estilos de jogos, selecione um dos 30 exemplos e use **Criar mini-jogo em nova cena**. Os exemplos são protótipos editáveis, com 30 layouts e oito famílias de regras: coleta, saída, percurso ordenado, contato com alvos, sobrevivência, fuga, entrega e corrida contra o tempo. WASD/setas movimentam o jogador; o HUD apresenta objetivos, tempo e resultado. Não são 30 motores independentes nem jogos comerciais completos (por exemplo, os alvos são desativados por contato e a corrida usa o controlador do jogador, não um veículo). Os dez níveis gráficos aparecem no conjunto; o nível 1 não usa textura por definição. Os níveis 5–10 têm a mesma classe de prévia PBR, e as funções superiores são offline no Blender. Os três materiais base são referenciados em todos os cenários; a biblioteca completa é demonstrada separadamente quando os arquivos estão disponíveis. Os mapas devem ser carregados na sessão pelo inspetor Componentes.
Auditoria: `npm test` inclui 51 testes, incluindo 1000 quedas parametrizadas, 30 cenas únicas, resultados de desafios, isolamento do projeto e acessibilidade dos objetivos por busca em grade. A primeira execução detectou uma rota bloqueada na arena; a correção preserva uma passagem central livre. A busca verifica obstáculos estáticos e não substitui teste humano de jogabilidade ou desempenho. O workflow `minigame-audit.yml` coleta capturas do editor real, HUD dos 30 exemplos, bancadas e materiais instalados. Consulte o resultado de cada execução antes de considerar a revisão aprovada.

### Revisão da auditoria: materiais e jogabilidade
A execução anterior produziu 49 PNGs (30 jogos, 14 bancadas, cinco materiais), mas falhou ao aguardar o sexto material. Os oito pacotes haviam sido baixados. A revisão admite mapas retangulares, reamostrados para dimensões potência de dois com limite de 1024 px no maior lado; não garante proporção exata para tamanhos arbitrários. A importação tem estados explícitos de carregamento, sucesso e erro, e bloqueia carregamentos concorrentes duplicados. Os testes da biblioteca são independentes da galeria de jogos, registram dimensões dos mapas e erros por material, e preservam evidências parciais.
As cenas com desafios agora validam jogador, referências dos objetivos, temporizador e regras de entrega/perseguição. Os objetivos protegidos não podem ser removidos deixando referências quebradas. O HUD diferencia progresso ordenado, entrega e sobrevivência. A bateria inclui execução com comandos reais do runtime, sem teletransporte, nos 24 protótipos sem perseguição; os outros seis ainda precisam de partidas completas com desvio do perseguidor. A renderização continua em prévia WebGL, sem equivalência a Unity HDRP.
Auditoria de materiais: https://github.com/douglascorreacavasso/Studio-Games/actions/workflows/pbr-complete.yml .

### Mistura PBR por superfície — nível 7+
No inspetor Componentes, escolha um material base e um Material secundário do catálogo. Ajuste intensidade (0–1), escala (.1–16) e metalicidade (0–1) da camada. Carregue os arquivos da base com Carregar mapas PBR; selecione os arquivos do segundo conjunto e use Carregar mapas da camada. Aplique o material e use nível gráfico 7 ou superior. A mistura WebGL usa máscara procedural em UV e combina albedo, normal e roughness; a metalicidade secundária é escalar, AO permanece da base. O shader usa oito unidades de textura. Sem os mapas da segunda camada, a prévia continua com a base. Os IDs e parâmetros persistem no JSON. A ponte Blender exporta nós editáveis de mistura com os mesmos parâmetros, mas o padrão do ruído não é idêntico ao WebGL. A mistura não representa pintura manual de máscaras, deslocamento da camada secundária ou render AAA. Auditoria dos oito materiais anteriores: https://github.com/douglascorreacavasso/Studio-Games/actions/runs/49368051165 . Comparação visual nova: workflow pbr-layer.yml.

### Alvenaria com geometria real
Em Malhas e qualidade, a partir do nível 4, use **Criar parede de pedras (nova cena)**. A receita padrão gera 57 pedras independentes (42 vértices e 80 triângulos cada), um peitoril, argamassa e pavimento. A abertura não contém faces que a fechem. Semente e irregularidade permitem variações reproduzíveis. A ferramenta Transformar peça em pedra irregular troca a topologia de uma caixa/laje selecionada, com confirmação para malhas personalizadas e histórico reversível. A parede usa Rock030, Ground037 e Bricks063; carregue os mapas pelo inspetor. O nível 7 permite a mistura procedural de pedra e musgo. As pedras são malhas procedurais, não scans; a colisão segue AABB, os UVs são planares, e ainda faltam sombras físicas no WebGL. Testes: 100 sementes, faces não degeneradas, arestas compartilhadas com orientação consistente, janela livre por raycast e desfazer/refazer. Workflow masonry-proof.yml registra capturas reais antes/depois da carga de texturas.

### Sombras direcionais em tempo real (experimental)
Em Malhas e qualidade, nível 5+, use **Abrir laboratório de sombras (nova cena)**. Ajuste Sombras direcionais (0–1) e salve a receita. O renderer WebGL gera um mapa ortográfico de profundidade de até 1024², com 9 amostras PCF, baseado nos triângulos reais. Reutiliza o mapa em geometria estática e o recalcula durante simulação. Requer pelo menos 9 unidades de textura e framebuffer compatível; o inspetor informa a disponibilidade. Projetos antigos sem parâmetro mantêm sombras desativadas; novos perfis aplicados a partir do nível 5 recebem intensidade .8. Sombras afetam a luz direta PBR e escurecem superfícies procedurais; ainda não há iluminação indireta, múltiplas luzes, cascatas, ray tracing nem garantia de desempenho em GPU local. O Blender mantém a iluminação própria. A revisão anterior de alvenaria foi homologada no workflow 49371995580. Novo teste shadow-proof.yml compara pixels com câmera fixa, verifica erros WebGL e disponibiliza capturas reais.

### Iluminação local colorida
Na bancada Ambientes, a partir do nível 5, adicione até quatro luzes pontuais. Cada fonte tem nome, posição XYZ, cor, alcance, intensidade (0–8) e estado ligado/desligado. A edição é reversível e persistida no projeto. O laboratório de luzes coloridas abre outra cena com fontes âmbar e azul. O WebGL usa atenuação aproximada por distância e resposta difusa/especular local; somente a luz direcional projeta sombras. Não é GI, HDRI ou iluminação cinematográfica. O modo isolado não usa fontes locais; níveis 1–4 as preservam mas não as renderizam. A ponte Blender exporta fontes POINT editáveis com intensidade convertida por fator aproximado, não equivalência fotométrica. A homologação do mapa de sombras anterior foi aprovada em 49377900584; a nova comparação visual é point-light-proof.yml. A exportação das novas fontes Blender ainda requer homologação própria.

### Escultura localizada e inspeção de topologia
Na bancada Malhas e qualidade (nível 4+), selecione uma malha editável. **Exibir malha de edição** mostra as arestas e vértices em raio-X; clique em um vértice projetado ou escolha seu índice. O vértice selecionado é amarelo. O modo de movimentação XYZ desativa a sobreposição para evitar conflito. A ferramenta apresenta contagem de arestas, bordas abertas, arestas não-manifold e faces degeneradas. Pincéis Inflar, Rebaixar e Suavizar atuam ao redor do vértice escolhido com raio local e força configuráveis. Cada aplicação é uma operação reversível. O algoritmo reduz a intensidade automaticamente quando necessário para evitar inversão ou colapso de faces; não detecta toda auto-interseção e não é escultura contínua de alta densidade. Mantém os limites de geometria e colisões AABB do editor. Testes: 300 operações em 100 pedras, seleção projetada, validação e histórico. Workflow sculpt-proof.yml verifica a interação e produz capturas reais. O laboratório de iluminação colorida anterior passou no Chromium em 49379173226.

### Escultura contínua por traços
Na bancada Malhas e qualidade, com uma malha selecionada, escolha pincel, raio e força e ative **Esculpir com mouse**. Arraste sobre os vértices projetados. O modo raio-X permite selecionar vértices ocultos; não há teste de visibilidade por superfície nesta ferramenta. O traço tem prévia, amostragem em intervalos de 10 pixels, máximo de oito amostras por evento e 128 aplicações por traço. A geometria é confirmada ao soltar; Escape ou cancelamento do ponteiro descartam a prévia. Um traço corresponde a uma entrada de histórico; os parâmetros do pincel persistem durante a sessão. Mantêm-se os limites normalizados, de densidade e de proteção local de faces. A escultura localizada da revisão anterior foi homologada no workflow 49382913750. O workflow sculpt-stroke.yml verifica a interação contínua, histórico e cancelamento no Chromium.

### Seleção de faces e inset
Com uma malha editável no nível 4+, ative **Selecionar faces na tela** e clique no triângulo desejado. A escolha usa coordenadas projetadas e profundidade dentro da peça selecionada; não considera ocultação por outros objetos. O triângulo é destacado em amarelo. O **Inset da face selecionada** cria três vértices internos e seis triângulos adicionais, sem alterar a borda externa ou o volume da peça. O fator deve ser maior que zero e menor que .95; o resultado continua editável e subdivisível. A seleção de faces é independente dos modos de escultura e translação. Ainda não há inset de regiões de várias faces, extrusão ou edição de arestas.
A primeira auditoria de escultura contínua registrou uma diferença visual após Desfazer. A verificação revisada compara o JSON efetivamente exportado após traço, undo, redo e ESC, além de salvar imagens. Não se considera a falha resolvida até a nova homologação. A bateria do núcleo tem 72 testes aprovados, incluindo os novos testes de faces.
