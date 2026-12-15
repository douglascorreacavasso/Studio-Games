# Biblioteca multidimensional e atmosfera — revisão de 15/12/2026
## Diagnóstico
Os 30 exemplos originais são cenários em três dimensões que reutilizam oito objetivos. Não devem ser vendidos como 30 motores distintos. Preservá-los e acrescentar modelos de mecânica independente, não apenas trocar câmera, textura ou objetivo. A biblioteca modelos.html tem seu próprio schema studio.games.template/1, passo fixo de 120 Hz e desenho Canvas 2D. O motor 3D continua separado. O acesso abre outra janela/aba para não perder a edição 3D. A versão desktop foi configurada para permitir exclusivamente essa página local, sem permitir navegação arbitrária.
## Matriz de mecânicas e evolução
| Família | Dimensão | Regra essencial | Modelo entregue | Próximo incremento |
|---|---|---|---|---|
| Linha/ritmo | 1D | eixo único, janela de passagem | Pulso na linha | ritmo sincronizado, sinais variáveis |
| Plataforma lateral | 2D | gravidade, salto condicionado ao chão, paredes | Ilhas e moedas | câmera scrolling, inimigos, plataformas móveis, editor de tiles |
| Voo | 2D | impulso e gravidade, colisão com bordas | Asas entre torres | geração infinita, dificuldade gradual |
| Balística | 2D | velocidade inicial e gravidade | Estilingue orbital | arraste, círculo/polígono, pilhas, solver de corpos e destruição |
| Arcade de disparos fictícios | 2D | projéteis, alvos e ondas | Defesa estelar | padrões, múltiplas ondas e controles |
| Engrenagens | 2D | conectividade e inversão de sentido | Oficina de engrenagens | transmissão com raios diferentes, torque, relação de dentes, juntas |
| Mistério | 2D | pistas, estado e tentativa | Arquivo de sinais | inventário, dedução não trivial, diálogos, eventos condicionais |
| Labirinto | 2D | obstáculos e chave/saída | Labirinto das chaves | edição de mapa, caminho autônomo, portas |
| Isométrico | 2.5D | projeção e colisão em coordenadas de jogo | pendente | tiles e profundidade ordenada |
| Corrida | 2D/3D | controle, pista, checkpoints, tempo | 3D existente, 2D pendente | aceleração, atrito, curvas, adversários |
| Estratégia | 2D/3D | recursos, decisão e unidades | 3D objetivo simplificado | seleção, economia, IA e pathfinding |
| Simulação | 2D/3D | regras de sistemas e recursos | 3D objetivo simplificado | ciclo de produção, estados e balanceamento |
| Aventura/RPG | 2D/3D | exploração, diálogo, inventário | 3D objetivo simplificado | quests, estados persistentes, NPCs |
| Sandbox/complexo | 3D | corpo, material, interação e regras combináveis | oficina 3D existente | integrações do plano diretor |
## Referências técnicas consultadas
- https://docs.godotengine.org/en/stable/tutorials/physics/physics_introduction.html — distinção de corpo cinemático, rígido e contato.
- https://docs.godotengine.org/en/latest/tutorials/physics/using_character_body_2d.html — plataforma, colisão e salto condicionado ao chão vs voo.
- https://docs.godotengine.org/en/stable/classes/class_pinjoint2d.html — restrições de articulação para futura evolução física das engrenagens.
- https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/reflection_probes.html — diferença entre reflexo ambiental aproximado e reflexo local por probes.
- https://docs.godotengine.org/en/4.5/tutorials/3d/environment_and_post_processing.html — referência de fog, glow e iluminação indireta.
As referências orientam a arquitetura; não foram incorporados engines externos nem assets proprietários dos jogos citados. Modelos são originais, inspirados em famílias de mecânicas.
## Reuso
Em Estilos de jogos → Abrir biblioteca de mundos 1D e 2D, escolha o modelo, jogue, ajuste nome e parâmetros, aplique e salve JSON. Cada escolha cria uma cópia nova. Outra IA pode gerar o mesmo schema via SGTemplates.template(id) e validar via validate antes de entregar. Não há ainda edição livre de layout, tiles, sprites, scripts, nem migração entre schema 2D e 3D.
## Atmosfera e qualidade visual
Textura descreve material; iluminação é energia incidente; reflexão depende de direção, normal, rugosidade e Fresnel; partículas são elementos visuais no espaço; bruma altera contraste pela distância. Não aumentar artificialmente o nível de textura porque há partículas.
Nesta versão, env.atmosphere é opcional e validado: count 0–400, speed 0–3, size 1–12, opacity 0–1, color hex, reflection 0–1, haze 0–1 e seed 0–1000000. Partículas são determinísticas no tempo informado, desenhadas em WebGL com teste de profundidade e sem escrita de profundidade, sem collider, sem alteração do projeto. Reflexo analítico de céu/chão usa Fresnel e rugosidade da superfície mapeada (N5+); bruma por distância é aproximada. Não é HDRI real, reflexão de outros objetos, névoa volumétrica ou iluminação global. Não existe promessa de aparência fotográfica. O laboratório de atmosfera (Ambientes) permite comparação com os efeitos desligados, preservando geometria.
## Testes e limites
166/166 testes aprovados no núcleo em 49584741834. Oito modelos com vitória por entradas reais de controle, negativos de plataforma/voo/engrenagem/mistério, repetição determinística, validação de parâmetros, preservação de base e partículas não físicas. A prova Chromium 49584867853 verifica a abertura da biblioteca, screenshots de oito modelos, edição/salvamento e vitória na linha, comparação atmosférica no mesmo cenário. O lançamento utiliza trajetória balística e alvo retangular, não solver de estruturas; engrenagens são lógica de transmissão, não torque físico; mistério é dedução básica. Não se trata de clonagem dos jogos comerciais ou de editor geral de jogos 2D concluído. A imagem original do usuário não foi usada como referência direta nesta rodada; a melhoria responde à descrição de iluminação/partículas/reflexos.

**Resultado confirmado:** prova Chromium 49584867853 aprovada, 166/166, 8 capturas de modelos, vitória na linha via teclado, exportação personalizada, comparação visual de atmosfera com geometria preservada. Artefato 16901198457. Os 8 projetos-base individuais estão em assets/templates/.
