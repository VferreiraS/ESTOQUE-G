# Kit de qualidade (gratuito)

Ferramentas de desenvolvimento — **nao afetam o site publicado** e nao geram custo.
Padrao para os projetos do Vitor: rodar antes de publicar.

## Instalar (uma vez)

```bash
npm install --ignore-scripts
pipx install semgrep   # ou: pip install semgrep num venv
```

## Rodar

```bash
npm run quality       # Biome + ESLint + Stylelint + HTMLHint
npm run quality:fix   # correcoes seguras automaticas + conferência
npm run format        # Biome formata JS/CSS/JSON
npm run security      # Semgrep (eval, innerHTML dinamico, document.write)
python3 -m http.server 8765 & npm run a11y   # Playwright + axe (acessibilidade)
npm run lighthouse    # Lighthouse CI (velocidade/acessibilidade)
npm run quality:full  # tudo acima (menos Lighthouse)
```

- **Biome**: formata e corrige JS/CSS/JSON.
- **ESLint**: erros e maus habitos no JavaScript.
- **Stylelint / HTMLHint**: CSS e HTML.
- **Playwright + axe**: tela real + acessibilidade (violacao critica reprova).
- **Lighthouse CI**: velocidade e boas praticas (aviso, nao trava).
- **Semgrep**: seguranca do codigo.

Regra: correcao automatica so a segura (`quality:fix`); o resto e aviso para revisar,
nunca reformatar o projeto inteiro de uma vez sem conferir o diff.
