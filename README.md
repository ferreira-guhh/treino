# Treino

App de musculação para o celular que funciona sem internet.

**No ar:** https://treino-one-sandy.vercel.app (abra no celular e use "Adicionar à tela inicial")

![Início, registro de séries e gráfico de evolução](docs/telas.webp)

## O que faz

- Fichas de treino com exercícios, séries e descanso
- Sugestão de carga para o próximo treino a partir do último
- Cronômetro de descanso com alarme
- Registro de corridas, histórico e gráficos de evolução
- Backup: exporta e importa os dados em um arquivo

Os dados ficam só no aparelho. Não há conta nem servidor.

## Tecnologias

React, TypeScript, Vite (PWA), Dexie (IndexedDB), Recharts e Vitest.

## Como rodar

```bash
npm install
npm run dev
npm test      # 56 testes
```
