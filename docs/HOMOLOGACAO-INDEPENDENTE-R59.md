# Homologação independente: memória de rotas 74d1cae
Somente testes/relatório; não modifica código de execução, main ou instalador.

Suíte Node/Linux: 354/354. A consulta de CI ao SHA fonte retornou sete workflows
push concluídos com sucesso (runs 51086914633, 51086914624, 51086914743,
51086914600, 51086914622, 51086914636 e 51086914627); nenhum no evento PR.
Não é homologação de Windows, Electron ou instalador.

Prova de jogabilidade do núcleo real: 12 mapas novos em três geometrias,
40.800 ticks comparados incluindo edição de obstáculo fora da rota em execução.
Nenhuma diferença de movimento/destino ou interseção com sólidos nos ticks.
O modo A* fez 56 planejamentos no controle equivalente; memória fez 44, com
12 reutilizações. Todos os 12 mapas iniciaram frios. Um controle separado
bloqueou integralmente a rota após editar a geometria e verificou que não
houve reutilização da rota anterior.

Comparador adicional LRU exato com mesmo limite 64, mesmo solver A*, mesmo
layout, início/destino e guarda de colisão. Mudança de localidade: 480 chamadas
sem cache, 236 LRU, 254 memória. Fases alternadas: 480, 56, 56. Sem
repetição: 96 em todos. Todos os caminhos coincidiram e passaram checagem
independente do trajeto varrido. Não há vantagem demonstrada da retenção
aprendida frente ao comparador forte; preservar como opção, sem promoção.

Reprodução: `npm test` e `node --test tests/independent-npc-r59.test.cjs`.
NPC contra outros NPCs, FPS e interface Windows não estão cobertos.
