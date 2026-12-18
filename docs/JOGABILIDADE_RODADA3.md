# Studio Games V3 — Rodada 3/5: jogabilidade e sistemas de cena

Autor: Douglas Corrêa Cavasso. Base preservada: commit b11df65569c32017f271cf3ed5b2ea816dbd811e (323 testes locais aprovados, cinco workflows Studio aprovados; ponte PLAYER aprovada em d247aaf).

## Como usar

Em `modelos.html`, escolha o RPG para ativar Vida, equipamentos e combate. Os projetos anteriores continuam funcionando sem os campos opcionais.

- Inicialize atributos, cadastre itens de cura/arma/armadura e inimigos, com vida, ataque e recompensas. A bolsa inicial permanece no editor de NPC. E alterna armas, Q alterna armaduras, F ataca o alvo vivo mais próximo em até 52 px e com linha de visão livre, H usa o primeiro consumível de cura disponível. Há botões de toque na prévia e no jogo exportado. Intervalo de ataque: 36 ticks; invulnerabilidade por contato: 90 ticks. O contato causa pelo menos 1 de dano. Inimigos são estacionários e o dano é por proximidade/contato, não por IA de perseguição. A animação opcional de sprite possui estados attack/hurt e indicadores procedurais de ação.
- Diálogos: no ramo que conclui a interação, use `reward.consume` com quantidades também exigidas por `when.items`. O sistema consome antes de conceder recompensas, desequipa o último item consumido e não repete a conclusão.
- Regras: defina até 16 variáveis inteiras; escolha evento (tick, start, action, score, npc, attack, hurt, defeat), teste até duas condições E/OU e aplique uma ação (mensagem, bônus, derrota, definir/somar variável). Regras executam em ordem do projeto, apenas enquanto a partida está ativa; o resultado de uma regra pode ser usado pela seguinte no mesmo tick. Limites de repetição/intervalo continuam válidos. Aumento de pontuação representa mudança do placar, não necessariamente coleta de objeto. Não há linguagem de script arbitrária.
- Plataforma: adicione superfícies unidirecionais ou rampas top-only de até 45°, sem sobrepor obstáculos. Coordenadas X, largura, Y inicial/final; as plataformas são horizontais, rampas usam interpolação pela posição central dos pés. Passe por baixo saltando e desça por uma unidirecional com ↓ + Espaço. Ainda não há colisão lateral de rampas ou rigid bodies.
- Iluminação: configure luz ambiente e até 8 fontes radiais, fixas ou acompanhando o jogador. Implementação 2D via Canvas: máscara de escuridão e brilho por cor. Não realiza sombras/oclusão de luz física. O motor de jogabilidade é independente da iluminação.
- Entrada: bordas de teclas e toque permanecem pendentes até um tick de simulação, mesmo se o usuário pressionar e soltar entre frames. A fila agrega no máximo uma borda por tecla por tick; não é uma gravação integral dos eventos.
- Use o histórico do projeto para desfazer e Exportar jogo para gerar HTML autocontido offline. Os novos campos não são garantidos na ponte PLAYER enquanto ela conservar o runtime anterior.

## Contrato e limites
Schema continua `studio.games.template/1`; novos campos opcionais `variables`, `rpg`, `surfaces`, `lighting`. A versão anterior não conhece esses novos campos; use o runtime atual para reproduzir as mecânicas. Modelos originais, materiais, texturas e motores 3D não alterados.

## Validação
`npm test` executa a regressão; os testes específicos cobrem consumo, equipamento, dano, recompensas, validação, eventos/variáveis, entrada entre frames, rampas e plataformas e invariância da simulação à iluminação. `python scripts/test_r3_browser.py` produz capturas e valida o editor e HTML exportado com Chromium offline. Workflow **Round 3 gameplay proof** publica relatório e imagens. A validação de navegador foi encaminhada ao CI porque o binário Chromium do ambiente local está ausente.
