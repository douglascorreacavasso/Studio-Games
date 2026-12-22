# Rotas de NPC: A* + memória de experiências

Na Biblioteca de Modelos → RPG → editor de NPCs, preencha a rota, clique em
**A* + memória** e aplique o NPC. O modo antigo **A*** continua disponível
e projetos existentes ficam como antes.

O grafo episódico registra uma aresta por cenário de colisão, início e
destino exatos. Concluir uma patrulha reforça a aresta; ficar bloqueado
descarta a experiência. O modelo tabular usa a frequência de sucessos para
retenção entre as 16 arestas menos recentes, com limite total de 64. Repete
somente o resultado exato já produzido pelo A*, sem alterar custo ou
restrições físicas. Mudou a geometria ou posição? Replaneja no A*. Isso não
é rede neural, prevenção de congestionamento entre personagens, nem mudança
de preferências de rota ou velocidade.

No editor, a memória guarda apenas as chaves e contagens no armazenamento
local. Ao reabrir, nenhum caminho é carregado desse armazenamento: o primeiro
uso de cada aresta executa A* novamente. Os caminhos ficam em memória na
simulação ativa. O jogo exportado carrega o mesmo algoritmo executável,
com memória em sessão. Storage indisponível/corrompido não bloqueia o jogo.

## Prova com o motor real

`node --test tests/template-npc-learning.test.cjs`: seis mapas de experiência
e quatro mapas de teste inéditos com a mesma patrulha e geometrias distintas.
O primeiro plano de cada holdout foi frio, sem reutilizar caminho de treino.
Nas voltas seguintes, 32 invocações A* no controle versus 8 no modo
adaptativo e 24 reutilizações, redução de 75% de cálculos nesse teste.
As posições e destinos coincidiram nos 4.200 ticks comparados; zero
sobreposição com os sólidos nesses ticks. Não é uma garantia de FPS nem de
ganho quando não há repetição. Testes adicionais cobrem alteração de mapa,
armazenamento corrompido, reinício, limite e runtime exportado.
