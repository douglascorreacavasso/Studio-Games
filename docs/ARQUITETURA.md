# Arquitetura • Studio Games 0.3.0

## Origem e independência
O repositório começou com .gitattributes. Nova fundação JavaScript, sem copiar a aplicação XODÓ nem escrever em seus dados. Os estudos V0.1 e V0.2 motivaram as onze áreas. O contrato de mundo XODÓ, Y-up, origem central, posição Y na base e rotação em graus orienta a interoperabilidade.

Fontes consultadas:
- Studio-XODO/js/03-contracts.js (c9e9479613e4), js/20-runtime.js (3404f11b3a5c), js/23-simulation.js (4acf0007f82e): contratos, apoio, simulação separada, sensores e mecanismos.
- XOD-/PROGRAMA/web/m001_v5.js (9f27f77eee76): componentes, estações e agrupamento de mundo.
- CAIN_Lab/core.js (b464922e8c10): políticas limitadas e simulações independentes; não há importação de aprendizagem do CAIN.
- S3D---Simula-3D/README.md (85c70d344417): organização por bancadas.
- ROBOFICINA/README.md (9ff327530cc0): oficina de componentes mecânicos; não há firmware integrado.
- EMOTION/README.md (2242edb17abe): referência futura de expressão de personagens, não integração implementada.

## Fluxo
```mermaid
flowchart TD
 A[Projeto novo / importação JSON XODÓ] --> B[Validação do contrato]
 B -->|inválido| Z[Erro: estado anterior preservado]
 B -->|válido| C[Projeto editável e histórico]
 C --> D[11 ateliês especializados]
 D --> E[Transação validada / desfazer / refazer]
 E --> C
 C --> F[Cópia de simulação]
 F --> G[Passos fixos 120 Hz]
 G --> H[Regras NPC / clips / gravidade]
 H --> I[Visualização 3D / eventos]
 I --> G
 F --> J[Parar e descartar cópia]
 J --> C
 C --> K[Exportar Studio Games ou XODÓ]
 C --> L[Desktop / VS Code]
```

## Contratos
src/project.js: validação estrutural, ID único, entidades (posição, tamanho, forma, massa, restituição, grupo), atores e clipes. Importação conserva o documento original no campo source; formas incompatíveis são aproximadas e registradas. Exportação XODÓ parcial: o original permanece disponível na exportação nativa Studio Games; não promete ida e volta sem perdas de regras, tipos ou materiais. Não executa scripts importados.
src/runtime.js: cópia de execução, passo fixo, terreno compartilhado, AABB e gravidade linear, NPCs com máquina de estados e clipes de posição/rotação de grupos. Massa é metadado; dinâmica não calcula impulso de massa, torque, joints, CCD ou física de veículos. AABB conservadora não equivale à colisão de malha. Clipes cinemáticos podem atravessar sólidos; não são dinâmica. Atores andam em terreno com colisão simplificada, não sobem plataformas nem planejam rotas.
src/scenes.js: exemplos sci-fi, corrida e plataforma; outros gêneros arena-base. Dois rovers em grupos, retorno em 12 s e espera de 5 s; dois NPCs independentes.
src/renderer.js: geometria procedural, WebGL com profundidade e iluminação direcional; fallback Canvas com ordenação por profundidade. Sem PBR, sombras, rig, GLB ou streaming.
src/editor.js: navegação 11 mesas, hierarquia, inspetor, importação/exportação, simulação não destrutiva, controles e console.

## Roadmap por ateliê
1. Mundos: ferramentas de seleção múltipla, gizmos, malhas, LOD, terreno por camadas, caminhos e exportador de jogo.
2. Ambientes: relevo editável, materiais PBR, iluminação, sombras, vegetação, água e clima.
3. Itens e veículos: biblioteca independente, encaixes, parâmetros, massa real e dinâmica.
4. Componentes: hierarquias, pivôs, edição de vértices, UV, GLB/glTF, materiais e validação.
5. Personagens: partes, esqueleto, juntas, IK, colisores, expressão e equipamento.
6. NPCs: percepção, navegação, memória, objetivos e decisões com evidências.
7. Regras: editor visual de nós, eventos, condições, ações e depuração; execução limitada e auditável.
8. Animação: timeline visual, keyframes por junta, interpolação, clips, transições, exportação.
9. Gravidade: solver de corpos rígidos, massas, impulso, atrito, articulação e teste de contato.
10. Estilos: templates jogáveis por gênero, controle, objetivos, HUD, regras e exportação.
11. Visualizador: modos isolados, medidas, níveis de detalhe, inspeção de animação e exportação.
Integrações futuras: XODÓ com mundos e corpos reais, ROBOFICINA, S3D, EMOTION, Godot, Unity, Blender. Nenhuma dependência obrigatória de outro repositório.

## Distribuição
Electron é candidato desktop, com janela isolada, menu de versão e identidade de instalação estável. NSIS assistido, escolha de pasta, atalhos, sem apagar dados de usuário. Pacotes Linux/macOS configurados. Não há binários, assinatura, serviço de atualização ou rollback homologados. Próxima etapa: versão instalada, comparar manifesto assinado, prévia, backup, migrar, verificar, restaurar em caso de falha.
VS Code: webview experimental, compartilhamento de fonte pelo script build:plugin, exportação via diálogo explícito. Sem execução de comandos fornecidos por projeto. Não homologado no host.
