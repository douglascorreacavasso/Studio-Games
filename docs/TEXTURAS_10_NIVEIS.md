# Studio Games — Contrato de texturas N1–N10 (R02/R07)
**Revisão:** 15/12/2026. Não confundir nível gráfico, camadas de material e resolução do arquivo. A interface anteriormente permitia selecionar N4 sem os mapas necessários; o efeito de fallback não correspondia ao normal map solicitado. N6 era descrito principalmente como produção Blender, N7 dependia de dois pacotes carregados na sessão, e N8–10 eram metas offline, não dez efeitos WebGL completos.

## Níveis cumulativos e critérios objetivos
| N | Conteúdo mínimo | Geração/prévia WebGL | Produção offline |
|---|---|---|---|
| 1 | Cor sólida, sem mapas | sem mapas | material simples |
| 2 | Albedo material-específico | 256², cor sem normal | cor |
| 3 | Albedo tilável, mipmaps, controle de repetição | 512² | UV/repetição |
| 4 | N3 + normal OpenGL coerente com altura | 1024², normalStrength > 0 | albedo/normal |
| 5 | N4 + rugosidade, metalicidade, AO | 1024², iluminação PBR direta aproximada | alvo de 2K e iluminação mais completa |
| 6 | N5 + micro-normal de segunda frequência | 1024², microStrength > 0 | microbump Blender |
| 7 | N6 + camada secundária e máscara | 1024², material secundário válido e amount > 0 | blend de materiais |
| 8 | N7 + altura/deslocamento geométrico | prévia de texturas N7; não certifica deslocamento | height + subdivisão/displacement no Blender; alvo 4K |
| 9 | N8 + assets escaneados e iluminação indireta | prévia N7; não gera scans | assets externos e Cycles; alvo 8K ainda não implementado |
| 10 | N9 + bake high→low, render cinematográfico | prévia N7; não certifica AAA | Cycles com parâmetros de produção; bake/high-poly e 8K completos pendentes |

Nível não é sinônimo de qualidade artística. A auditoria verifica resolução e canais ativos, não realismo perceptual. N8–N10 não são certificados no editor. O exportador de mapas procedurais aceita até 2048 px, não cria fotografias nem scans. Mapas importados podem ter resolução original superior; o editor reduz a 1024 px. Um pacote importado com resolução insuficiente ou sem AO/metalicidade pode ser usado, mas não passa o critério completo do nível.

## Gerador local
src/texture-engine.js contém oito receitas originais (alvenaria, madeira, dois metais, tecido, solo/musgo, rocha). Elas usam campos periódicos multiescala e estrutura por material: juntas de alvenaria, veios e separações das tábuas, oxidação com variação de rugosidade/metalicidade, trama do tecido, microvariação da rocha e do solo. O mapa normal é calculado a partir de derivadas da altura periódica, OpenGL +Y. Gera seis canais RGBA exportáveis: albedo, normal, roughness, metallic, ao, height. Não são arquivos AmbientCG nem cópias dos scans com os mesmos IDs de compatibilidade.

Em WebGL, pacote importado tem prioridade para IDs normais. Sem pacote, a receita conhecida é gerada localmente. IDs Custom sem mapas ficam explicitamente ausentes; não inventar um scan. O modo de origem procedural com semente explícita não utiliza mapas importados do mesmo ID. Até oito receitas geradas por cena (ordem estável da cena), além do limite existente de oito pacotes importados; outras variantes não passam a auditoria. A mudança de resolução libera texturas geradas anteriores. A geração inicial é síncrona e pode causar latência; não foi homologada em GPU/CPU do usuário.

## Uso por outra IA (contrato de projeto)
Não basta definir render.level. Defina render.style e render.quality coerentes, e surface em cada objeto. Exemplo de N4, sem dependência de arquivos:
```json
{
  "render": {"style":"realistic","quality":"medium","level":4,"settings":{"tiling":1,"normalStrength":1}},
  "surface": {"kind":"stone","asset":"Rock030","scale":1,"roughness":0.85,"metallic":0,"textureSeed":42}
}
```
O fragmento surface pertence à entidade (não ao nível raiz). textureSeed é opcional, inteiro de 0–1000000, apenas para IDs conhecidos. Omiti-lo permite prioridade dos mapas externos. Para N7, acrescente `"layer":{"asset":"Ground037","amount":0.8,"scale":1.5,"metallic":0}` à superfície e use render.level=7, quality=ultra, microStrength>0. A escolha de cor/material deve respeitar o objeto físico; não substituir textura por geometria fictícia.

No editor: Componentes → origem da textura, biblioteca e semente → Aplicar material; Qualidade → nível → Aplicar nível gráfico → Auditar texturas efetivas da cena / Exportar auditoria de texturas JSON. O relatório identifica origem, dimensões, canais, objetos, mistura ativa e nível de prévia. Não chamar N8–10 de realizados com base apenas no número solicitado.

## Exportação de mapas (sem download)
```bash
node scripts/generate-texture.cjs Bricks063 1024 assets/procedural-pbr
node scripts/generate-texture.cjs Rock030 1024 assets/procedural-pbr/seed-42 42
```
O exportador salva seis PNGs e material.json com origem, seed, resolução, normalConvention e SHA-256. Preserva diretórios existentes; não sobrescreve scans. No Blender, `--generate-procedural` permite gerar receitas conhecidas que estejam faltando, com Node.js instalado. `--procedural-root` indica biblioteca gerada. `--strict-textures` preserva a exigência de resolução exata para mapas externos; semente explícita não pode ser substituída por scan. O bridge informa redução de resolução. Quando exportação com --physics está ativa, deslocamento visual N8 de sólidos é desabilitado para não modificar seu collider; não implica validação de toda física do Blender.

## Limitações e próximos passos
- Texturas de referência fotográficas e fotogrametria continuam sendo necessárias para realismo alto, especialmente N9–10; materiais procedurais não garantem aparência AAA.
- UV planar por face é aproximação; tangentes ortogonais corrigidas, porém UVs autorais, triplanar suave, UDIM, pintura de máscaras, POM, streaming, HDRI/IBL e bake high→low ainda pendentes.
- Mapas de arquivo externo importados são de sessão; a receita e seed são persistentes. Não confundir arquivo de projeto com empacotamento de mapas externos.
- A prova visual deve comparar o mesmo cenário/câmera, normal desligado vs ligado, microdetalhe desligado vs ligado, todos os níveis e mapas reais exportados. Não declarar o Blender homologado apenas por alteração de código.

## Benchmark de mimetismo — receitas estruturais adicionais
As referências visuais enviadas mostram oito esferas (madeira, tijolo, concreto, chapa metálica, tecido, pedra, solo, cerâmica) e objetos completos. A receita inicial não distinguia concreto, chapa em relevo, seixos, cerâmica e outros acabamentos. Acrescentadas oito receitas Studio* com seis mapas, periodicidade, escolha no catálogo e bridge Blender; as oito anteriores permanecem inalteradas. Esta etapa não é reprodução de geometria ou fotogrametria, e não certifica fidelidade de 100%. Referências não são incorporadas às texturas. A validação de normal/periodicidade foi executada diretamente no módulo; CI completo e inspeção visual seguem separados.

## Revisão V4 — OTA e detalhe estrutural
OTA commit 0f56367d41ae36a7cb36681c673d0aadf382a0b8 acrescenta inspeção de aparência com segmentação GrabCut, bandas espaciais, histograma direcional e contraste de bordas. O Studio acrescenta oito receitas Ref* (24 totais, preserva as 16 anteriores): linhas e veios de madeira, argamassa clara e tijolo irregular, poros de concreto, chapa com juntas e relevo diagonal, trama diagonal, blocos arredondados, seixos deslocados e cerâmica em duas cores. Ensaio offline com mapas 1024², calibrado nas próprias referências. Não é homologação do viewport nem reprodução de todos os objetos. O script scripts/compare-material-ota.py aceita recortes de esfera e uma instalação local do OTA; não usa profundidade fictícia. Ainda há diferenças de direção, relevo, iluminação e emendas UV não certificadas; rejeitar aprovação integral.
