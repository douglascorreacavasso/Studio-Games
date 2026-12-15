# Mimetismo condicionado à referência — OCROTA + MRC + Studio Games

A V5 foi rejeitada. O novo motor offline de análise recebe recortes de esferas (não infográficos inteiros), usa o módulo material_curvature do OCROTA para desprojetar uma região angular visível sob hipótese de esfera, e padroes_textura do MRC para medir periodicidade e orientação. O Studio Games estima cor sem iluminação por um modelo simplificado, gera seis mapas, aplica altura radial por interseção aproximada de raios e compara relevo desligado e ligado. V6 exagerou o relevo; V7 usa amplitudes distintas para cada material. Não é recuperação métrica, não é um scan, e a textura reutiliza amostras de pixels visíveis. A resolução de 1024 não significa detalhe original nessa resolução.

Uso local com NumPy, OpenCV e Pillow:
```bash
python scripts/mimic-reference.py recorte.png --ocrota-root ../OCROTA --mrc-root ../MRC --material stone --out resultado
python -m unittest discover -s tests -p test_reference_surface.py
```

Os PNGs podem ser carregados como material Custom no editor existente; a prévia de deslocamento radial é externa ao viewport WebGL. Nenhum asset completo homologado. Consultar reference-ocrota-mrc-v7.json para resultados e limites.
