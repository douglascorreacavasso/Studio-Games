# Fogo e magma — referências visuais, 17/12/2026
Dez imagens fornecidas pelo usuário, em ordem de envio, analisadas visualmente. Não são texturas de produção licenciadas nem mapas PBR. Não foram republicadas, recortadas ou tiveram marcas removidas. Os hashes abaixo identificam os arquivos locais (prefixos SHA-256).
| Nº | Dimensão | Hash | Características observadas | Receita inicial |
|---|---|---|---|---|
|1|447×447|0e26fff9737eb134|Faixas curvas chapadas, vermelho, laranja e amarelo|stylized|
|2|740×493|b17246dd8141a863|Línguas inclinadas, brasas e fundo escuro|wind|
|3|554×554|ac65b8b74be73702|Filamentos densos, sobrepostos, alta luminosidade|turbulent|
|4|606×280|1a72d859cebcdc0e|Frente horizontal, chamas e fumaça cinza|front|
|5|740×740|31f08ec016dafc23|Chama clara em faixa; quadriculado é fundo RGB, não alfa comprovado|front|
|6|365×547|748df0b7b8ad9158|Chamas baixas e altas, brasas isoladas|wind|
|7|2048×1170|340b02a2dbcd38ae|Membranas curvas luminosas e regiões escuras|turbulent|
|8|800×800|8a4f059216e67538|Rede de células brilhantes, massas alaranjadas; aparência estilizada|energy|
|9|640×359|97e36ac201a7a226|Partículas, trilhas luminosas e desfoque|embers|
|10|365×547|23ed204aa173d6d0|Magma próximo: crosta escura granular e fissuras quentes|magma|

A receita original de estudo gera cor RGBA e máscara emissiva separada, semente e instante reproduzíveis. A prévia Canvas é acessível na bancada de qualidade junto à biblioteca existente; exporta apenas receita JSON, não pacote de seis mapas. As referências são descrições qualitativas, não reconstrução fotométrica. Magma é superfície opaca, fogo é efeito com transparência; não devem usar a mesma receita de pedra. A geometria existente dos totens, mapas aprovados e biblioteca não são modificados. A integração com shader 3D, partículas volumétricas, distorção térmica, luz dinâmica, mapas de magma e atlas de jogos ainda depende de desenvolvimento e validação. Sete verificações direcionadas aprovadas em JS; CI e prévia no navegador não homologados nesta entrega.

## Atlas animado de sprites
A bancada gera folhas de 4, 8, 16 ou 32 quadros, de 16 a 128 px por quadro, a 4–24 FPS dentro de um ciclo de 0,5–8 s. Quadros em ordem de leitura com coordenadas e duração declaradas. Duas janelas temporais são misturadas suavemente com alfa pré-multiplicado e saída alfa straight; o início e o fim do ciclo coincidem. Exportação JSON studio.games.fire-atlas/1 com PNG RGBA e máscara emissiva cinza codificados em base64. Magma estático não é aceito no atlas. Não é simulação de combustão nem fogo volumétrico e o atlas ainda não está conectado ao renderizador de jogos. Dez testes JS direcionados passaram nesta sessão, três novos; homologação visual/CI pendentes. Receitas antigas preservadas.
