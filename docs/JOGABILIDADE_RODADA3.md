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
- Use o histórico do projeto para desfazer e Exportar jogo para gerar HTML autocontido offline. A ponte PLAYER foi sincronizada com o runtime desta rodada e passou em teste de importação e combate RPG; a ponte 3D separada foi preservada.

## Contrato e limites
Schema continua `studio.games.template/1`; novos campos opcionais `variables`, `rpg`, `surfaces`, `lighting`. A versão anterior não conhece esses novos campos; use o runtime atual para reproduzir as mecânicas. Modelos originais, materiais, texturas e motores 3D não alterados.

## Validação
`npm test` executa a regressão; os testes específicos cobrem consumo, equipamento, dano, recompensas, validação, eventos/variáveis, entrada entre frames, rampas e plataformas e invariância da simulação à iluminação. `python scripts/test_r3_browser.py` produz capturas e valida o editor e HTML exportado com Chromium offline. Workflow **Round 3 gameplay proof** publica relatório e imagens. A validação de navegador foi encaminhada ao CI porque o binário Chromium do ambiente local está ausente.

## Resultado de homologação — 18/12/2026
- Base anterior: 323/323 testes; candidato de jogabilidade: 336/336; integração consolidada com as novas pontes: 343/343, também no Windows.
- Prova Chromium offline aprovada: editor e jogo exportado, bônus 20, variável derrotas = 1, duas gemas, zero erros; [capturas e HTML](https://github.com/douglascorreacavasso/Studio-Games/actions/runs/50288039907/artifacts/17222386869).
- PLAYER: [importação 2D/RPG](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50288043993/artifacts/17220764690), [ponte 3D](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50288044058/artifacts/17223072875) e quality gate aprovados.
- Windows NSIS 0.4.1: candidato `bfd1dea1d12f58c54645b832ef8dca6263907717` compilado e instalado limpo em CI Windows x64. Reparo/reinstalação preservou marcador SHA-256 dos dados; desinstalação removeu executável sem apagar o marcador. A prova abriu oficina e 13 modelos e ativou RPG no executável instalado. [Instalador e evidências](https://github.com/douglascorreacavasso/Studio-Games/actions/runs/50288365505/artifacts/17221468630). O ZIP de artefatos tem 103.378.326 bytes, SHA-256 406bc74c70c30a0f5aa085b18bce1c06e083cd9bf96a0cfaa73f130327f272c9. Este resultado não comprova assinatura de código, atualização automática, atualização entre versões diferentes ou instalação no computador do usuário. O link de artefato pode expirar e exige autenticação GitHub.

### Release estável publicada
- [Studio Games v0.4.1](https://github.com/douglascorreacavasso/Studio-Games/releases/tag/v0.4.1) — executável direto, 103.280.139 bytes, sha256:3b22db6cfdd341d5e368d80c26b5a3ca6a178de90203061505393030a1cf1b1a. O hash foi comparado com o relatório do instalador integrado antes de publicar.
- [Prova integrada Windows](https://github.com/douglascorreacavasso/Studio-Games/actions/runs/50376907183), [workflow de publicação](https://github.com/douglascorreacavasso/Studio-Games/actions/runs/50377217009), [captura real da interface instalada](https://github.com/douglascorreacavasso/Studio-Games/releases/download/v0.4.1/studio-installed.png).
- O histórico de candidatos e os artefatos anteriores permanecem disponíveis até sua expiração; use a release para download permanente.


## Rodada 4 — recuperação e atualização 0.4.2
- Recuperação local de projetos 2D e workspaces 3D, com SHA-256, retenção das oito cópias válidas mais recentes, detecção de cópia danificada e restauração confirmada. No navegador usa IndexedDB; no desktop, diretório de dados do usuário.
- Verificação de atualização para Windows x64: consulta release estável do repositório oficial, valida versão/nome/URL/tamanho/SHA-256, baixa para arquivo parcial, verifica em memória e em disco, e abre a pasta para instalação manual. Sem instalação automática ou assinatura Authenticode.
- Resultados: 351/351 testes; prova Chromium de recuperação 2D e 3D aprovada sem erros; instalador Windows 0.4.2 compilado, testado com instalação limpa, reparo, recuperação, desinstalação e atualização 0.4.1 → 0.4.2 com preservação dos dados.
- Detalhes: [recuperação](RECUPERACAO_RODADA4.md).
