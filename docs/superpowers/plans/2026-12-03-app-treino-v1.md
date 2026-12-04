# App de treino v1 — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** PWA offline para registrar musculação, calistenia e corrida, com timer de descanso automático, sugestão do próximo treino e estatísticas com projeção.

**Arquitetura:** SPA React sem backend. Os dados ficam no IndexedDB via Dexie, e cada tela lê com `useLiveQuery`. As regras (progressão, estatísticas, backup) ficam em funções puras em `src/domain/`, testadas com Vitest. As telas só chamam essas funções e o banco.

**Stack:** Node 24, Vite + React 18 + TypeScript (strict), Dexie 4 + dexie-react-hooks, react-router-dom (HashRouter), vite-plugin-pwa, Recharts, Vitest + @testing-library/react + fake-indexeddb, deploy na Vercel.

**Spec:** `C:\Users\guale\OneDrive\Documents\Segundo Cerebro\10 - Projetos\App de treino.md` (seção "Escopo da v1").

## Restrições globais

- Interface toda em português (pt-BR). Datas são guardadas como ISO string e a semana começa na segunda (horário local).
- Sem login e sem servidor. Nada sai do aparelho, a não ser pelo export JSON que o próprio usuário faz.
- Carga é guardada sempre em **kg**. A unidade (kg/lb) só muda a exibição (1 kg = 2.20462 lb).
- Campos numéricos aceitam vírgula ou ponto ("22,5" = 22.5) e usam `inputMode="decimal"`.
- Séries do tipo `aquecimento` não entram em nenhuma estatística nem na progressão.
- Exercício `tempo`: o campo `reps` guarda **segundos**.
- Pensado para celular primeiro (largura de 360px), com alvos de toque de pelo menos 44px e barra inferior com Início, Histórico, Estatísticas e Fichas.
- O timer vibra (`navigator.vibrate`) e toca um bipe (Web Audio) no fim. Durante o treino, a tela fica acesa com a Wake Lock API.

## Foco de revisão

1. **App fechado ou recarregado no meio do treino:** ao reabrir, o Início mostra "Continuar treino" e a tela volta com todas as séries marcadas (Tarefa 7).
2. **Import de JSON inválido ou de outra versão:** é recusado com uma mensagem e os dados atuais não mudam (Tarefa 5).
3. **Tela bloqueada ou app em segundo plano durante o descanso:** ao voltar, o timer mostra o tempo restante certo (ou já terminou), sem "congelar" (Tarefa 8).
4. **Excluir um exercício usado em ficha ou histórico:** a exclusão é bloqueada com um aviso. Só exercícios criados pelo usuário e sem uso podem ser excluídos (Tarefa 6).
5. **Teclado pt-BR digitando "22,5" ou campo vazio:** vira 22.5, e campo vazio não salva `NaN` (Tarefa 6, `parseNum`).

---

## Estrutura de arquivos

```
src/
  main.tsx, App.tsx, app.css        shell, rotas, barra inferior
  db/schema.ts                      tipos + classe Dexie `db`
  db/seed.ts                        ~50 exercícios iniciais + ensureSeed()
  domain/num.ts                     parseNum, kg<->lb
  domain/progression.ts             suggestNext()
  domain/stats.ts                   e1rm, séries, PRs, volume, sequência, corrida, projeção
  domain/backup.ts                  exportAll / importAll
  hooks/useRestTimer.ts             timer por timestamp + vibração/bipe
  hooks/useWakeLock.ts
  screens/Home.tsx, Workout.tsx, RunForm.tsx, Templates.tsx, TemplateEditor.tsx,
          Exercises.tsx, History.tsx, Stats.tsx, Settings.tsx
  test/setup.ts                     fake-indexeddb + jest-dom
```

## Interfaces compartilhadas (Tarefa 2 define, todas usam)

```ts
// src/db/schema.ts
export type MuscleGroup = 'peito'|'costas'|'ombros'|'biceps'|'triceps'|'pernas'|'gluteos'|'abdomen'|'panturrilha'|'antebraco'
export type ExerciseKind = 'carga'|'corporal'|'tempo'
export interface Exercise { id: string; name: string; group: MuscleGroup; kind: ExerciseKind; lowerBody: boolean; defaultRestSec: number; custom: boolean }
export type ProgressionRule =
  | { type: 'dupla'; repMin: number; repMax: number; step: number }
  | { type: 'linear'; reps: number; step: number }
export interface TemplateExercise { exerciseId: string; sets: number; rule: ProgressionRule; restSec: number }
export interface Template { id: string; name: string; exercises: TemplateExercise[]; updatedAt: string }
export type SetType = 'normal'|'aquecimento'|'drop'|'falha'
export interface WorkoutSet { load: number; reps: number; type: SetType; done: boolean; suggested?: { load: number; reps: number; deltaLoad: number } }
export interface WorkoutExercise { exerciseId: string; rule?: ProgressionRule; restSec: number; sets: WorkoutSet[] }
export interface Workout { id: string; templateId?: string; startedAt: string; finishedAt?: string; exercises: WorkoutExercise[] }
export type RunType = 'leve'|'intervalado'|'longo'
export interface Run { id: string; date: string; distanceKm: number; durationSec: number; type: RunType; note?: string }
export interface Settings { id: 'app'; unit: 'kg'|'lb'; defaultRestSec: number }
// Dexie: exercises 'id,name', templates 'id', workouts 'id,startedAt,finishedAt', runs 'id,date', settings 'id'
export const db: AppDB
export const newId: () => string   // crypto.randomUUID()
```

---

### Tarefa 1: Projeto, PWA e shell de navegação

**Arquivos:** criar a base do Vite (`package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`), `src/main.tsx`, `src/App.tsx`, `src/app.css`, `src/test/setup.ts`, `src/App.test.tsx` e `public/icon-192.png` / `icon-512.png` (ícone simples). Atualizar o `.gitignore` para incluir `dist/`.

**Interfaces:** produz `<App/>` com HashRouter e as rotas `/`, `/treino/:id`, `/corrida/:id?`, `/historico`, `/estatisticas`, `/fichas`, `/fichas/:id`, `/exercicios`, `/ajustes`. As telas ainda não implementadas renderizam um `<h1>` com o nome.

- [ ] **Passo 1:** rodar `npm create vite@latest . -- --template react-ts` dentro da pasta (manter `CLAUDE.local.md` e `.gitignore`), depois `git init`. Instalar `dexie dexie-react-hooks react-router-dom recharts` e, como dev, `vite-plugin-pwa vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event fake-indexeddb`. Adicionar o script `"test": "vitest run"`.
- [ ] **Passo 2:** configurar o `vite.config.ts` com `VitePWA({ registerType: 'autoUpdate', manifest: { name: 'Treino', short_name: 'Treino', lang: 'pt-BR', display: 'standalone', theme_color: '#111111', background_color: '#111111', icons: [192, 512] } })` e `test: { environment: 'jsdom', setupFiles: 'src/test/setup.ts' }`. O `setup.ts` importa `fake-indexeddb/auto` e `@testing-library/jest-dom/vitest`.
- [ ] **Passo 3: escrever o teste que falha.** Arquivo `App.test.tsx`, teste `mostra a barra inferior com as 4 abas`: renderizar `<App/>` e esperar os links "Início", "Histórico", "Estatísticas" e "Fichas".
- [ ] **Passo 4:** rodar `npm test` e confirmar que FALHA.
- [ ] **Passo 5:** implementar `App.tsx` (rotas + `<nav>` fixa embaixo) e o `app.css` (tema escuro, mobile-first).
- [ ] **Passo 6:** rodar `npm test` (deve PASSAR) e `npm run build` (gera `dist/` com `manifest.webmanifest` e `sw.js`).
- [ ] **Passo 7:** commit `chore: scaffold PWA com shell de navegação`.

### Tarefa 2: Modelo de dados, banco e exercícios iniciais

**Arquivos:** criar `src/db/schema.ts`, `src/db/seed.ts` e `src/db/seed.test.ts`.

**Interfaces:** produz os tipos e o `db` acima, além de `ensureSeed(): Promise<void>`, que insere os exercícios e `Settings { id:'app', unit:'kg', defaultRestSec: 90 }` só se as tabelas estiverem vazias. O `main.tsx` chama `ensureSeed()` antes de renderizar.

- [ ] **Passo 1: escrever os testes que falham** (`seed.test.ts`, com `db.delete(); db.open()` no `beforeEach`):
  - `insere pelo menos 50 exercícios com grupo e tipo`: `await ensureSeed()`. Esperar `count >= 50`, que todo `group` esteja em `MuscleGroup` e que tenha pelo menos um de cada `kind`.
  - `é idempotente`: rodar duas vezes e o count deve ficar igual.
  - `cria settings padrão`: `db.settings.get('app')` igual a `{ id:'app', unit:'kg', defaultRestSec: 90 }`.
- [ ] **Passo 2:** rodar `npm test seed` e confirmar que FALHA.
- [ ] **Passo 3:** implementar o schema (versão 1, com os índices da seção de interfaces) e o seed. A lista cobre todos os grupos e inclui calistenia (flexão, barra fixa, paralela, agachamento livre e afundo como `corporal`; prancha e L-sit como `tempo`). `lowerBody: true` em pernas, glúteos e panturrilha. Descanso de 120s nos compostos, 90s nos demais e 60s em `tempo`. Usar ids fixos legíveis (`supino-reto`, `prancha`…) e `custom: false`.
- [ ] **Passo 4:** rodar `npm test seed` e confirmar que PASSA.
- [ ] **Passo 5:** commit `feat: modelo de dados e exercícios iniciais`.

### Tarefa 3: Sugestão do próximo treino (progressão)

**Arquivos:** criar `src/domain/progression.ts` e `src/domain/progression.test.ts`.

**Interfaces:** produz
```ts
export interface Suggestion { load: number; reps: number; deltaLoad: number }
export function suggestNext(rule: ProgressionRule, kind: ExerciseKind, history: WorkoutSet[][]): Suggestion
// history: sessões anteriores desse exercício, da mais recente para a mais antiga; cada uma só com séries done e type !== 'aquecimento'
export function defaultRule(ex: Exercise): ProgressionRule
// carga -> dupla 8–12 step 2.5 (lowerBody: 5); corporal -> dupla 6–12 step 1; tempo -> linear reps 30 step 5
```

Regras (vindas da spec):
- Sem histórico: `{ load: 0, reps: repMin | reps, deltaLoad: 0 }`.
- `kind !== 'carga'`: a carga continua a mesma (lastro). A sugestão é `reps = menor reps da última sessão + step`, com `deltaLoad: 0`.
- **dupla / carga:** se todas as séries da última sessão tiveram `reps >= repMax`, sugerir `load + step` com `reps = repMin`. Senão, mesma carga e `reps = clamp(menorReps + 1, repMin, repMax)`.
- **linear / carga:** se todas as séries tiveram `reps >= rule.reps`, sugerir `load + step`. Se as **3 últimas sessões** falharam, sugerir deload `round(load * 0.9 / 2.5) * 2.5`. Senão, manter. O `reps` é sempre `rule.reps`.
- A carga base é a maior carga entre as séries da última sessão.

- [ ] **Passo 1: escrever os testes que falham.** Um `it` por caso, com `s(load, reps)` como helper de `WorkoutSet`:
  - sem histórico, dupla 8–12 → `{0, 8, 0}`
  - dupla, `[[s(40,12),s(40,12),s(40,12)]]` step 2.5 → `{42.5, 8, 2.5}`
  - dupla, `[[s(40,12),s(40,10),s(40,9)]]` → `{40, 10, 0}`
  - linear 5 reps step 5, `[[s(100,5)×3]]` → `{105, 5, 5}`
  - linear, 3 sessões falhadas com 100 kg → `{90, 5, -10}`
  - linear, 2 sessões falhadas → `{100, 5, 0}`
  - corporal dupla 6–12 step 1, `[[s(0,10),s(0,8)]]` → `{0, 9, 0}`
  - tempo linear step 5, `[[s(0,30),s(0,35)]]` → `{0, 35, 0}`
  - `defaultRule` para supino → `{type:'dupla',repMin:8,repMax:12,step:2.5}`; para agachamento → step 5
- [ ] **Passo 2:** rodar `npm test progression` e confirmar que FALHA.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** rodar `npm test progression` e confirmar que PASSA.
- [ ] **Passo 5:** commit `feat: sugestão do próximo treino`.

### Tarefa 4: Estatísticas, corrida e projeção

**Arquivos:** criar `src/domain/stats.ts` e `src/domain/stats.test.ts`.

**Interfaces:** produz
```ts
export interface Point { date: string; value: number }
export function e1rm(load: number, reps: number): number            // Epley: reps===1 ? load : load*(1+reps/30)
export function exerciseSeries(workouts: Workout[], ex: Exercise): Point[] // 1 ponto por treino finalizado: carga → melhor e1rm; corporal/tempo → maior reps
export function personalRecords(workouts: Workout[], ex: Exercise): { maxLoad?: Point; maxE1rm?: Point; maxReps?: Point }
export function weekStart(d: Date): Date                           // segunda 00:00 local
export function weeklySetsByGroup(workouts: Workout[], exercises: Exercise[], week: Date): Partial<Record<MuscleGroup, number>>
export function trainingDays(workouts: Workout[], runs: Run[]): string[]     // 'YYYY-MM-DD' únicos
export function weekStreak(days: string[], today: Date): number    // semanas seguidas com ≥1 dia, contando a atual se já tiver treino
export function paceSecPerKm(distanceKm: number, durationSec: number): number
export function weeklyRunKm(runs: Run[], weeks: number, today: Date): { week: string; km: number }[]
export function projection(points: Point[], weeksAhead?: number): Point[] | null  // padrão 8
```
- Projeção: regressão linear (mínimos quadrados, x em dias) sobre os pontos das **últimas 8 semanas**. Retorna `null` se houver menos de 4 pontos. Senão, retorna um ponto por semana, do último ponto real até `weeksAhead` semanas à frente.
- Toda função ignora treinos sem `finishedAt` e séries `aquecimento` ou `done:false`.

- [ ] **Passo 1: escrever os testes que falham:**
  - `e1rm(100,1)===100`; `e1rm(100,10)` ≈ 133.33
  - `exerciseSeries` ignora aquecimento: um treino com `s(60,10,'aquecimento')` e `s(80,5)` → valor `e1rm(80,5)`
  - `exerciseSeries` ignora treino sem `finishedAt`
  - `weeklySetsByGroup` conta `normal`, `drop` e `falha` (3 séries de supino → `{peito:3}`) e não conta aquecimento
  - `weekStart(new Date('2026-12-03T10:00'))` → segunda `2026-11-30` 00:00
  - `weekStreak` com treinos nas 3 últimas semanas, incluindo a atual → 3; com um buraco na semana passada → 1
  - `paceSecPerKm(5, 1500) === 300`
  - `projection` com 3 pontos → `null`; com 4 pontos semanais 100, 102, 104, 106 → último ponto (8 semanas depois) ≈ 122
- [ ] **Passo 2:** rodar `npm test stats` e confirmar que FALHA.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** rodar `npm test stats` e confirmar que PASSA.
- [ ] **Passo 5:** commit `feat: estatísticas e projeção`.

### Tarefa 5: Backup (exportar/importar)

**Arquivos:** criar `src/domain/backup.ts` e `src/domain/backup.test.ts`.

**Interfaces:** produz
```ts
export interface Backup { app: 'treino'; version: 1; exportedAt: string; exercises: Exercise[]; templates: Template[]; workouts: Workout[]; runs: Run[]; settings: Settings[] }
export async function exportAll(): Promise<Backup>
export async function importAll(raw: string): Promise<{ ok: true } | { ok: false; error: string }>
```
O import valida tudo antes de escrever: JSON válido, `app==='treino'`, `version===1`, todos os arrays presentes e cada item com os campos obrigatórios nos tipos certos. Depois apaga e reinsere tudo **numa transação Dexie**. Mensagens de erro: `"Arquivo não é um backup do Treino"` e `"Versão de backup não suportada"`.

- [ ] **Passo 1: escrever os testes que falham:**
  - `exporta e reimporta igual`: seed + 1 treino + 1 corrida → `exportAll` → limpar banco → `importAll(JSON.stringify(b))` → os counts e o treino batem com o original
  - `recusa JSON quebrado sem mexer nos dados`: `importAll('{oops')` → `ok:false`, counts iguais aos de antes
  - `recusa outra versão`: `version: 2` → `error === 'Versão de backup não suportada'`
  - `recusa treino malformado`: `workouts:[{id:1}]` → `ok:false` e os dados continuam intactos
- [ ] **Passo 2:** rodar `npm test backup` e confirmar que FALHA.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** rodar `npm test backup` e confirmar que PASSA.
- [ ] **Passo 5:** commit `feat: exportar e importar backup`.

### Tarefa 6: Exercícios e Fichas

**Arquivos:** criar `src/domain/num.ts`, `src/domain/num.test.ts`, `src/screens/Exercises.tsx`, `src/screens/Templates.tsx`, `src/screens/TemplateEditor.tsx` e `src/screens/templates.test.tsx`.

**Interfaces:**
- Consome: `db`, `newId` e `defaultRule`.
- Produz: `parseNum(s: string): number | null` (aceita vírgula, retorna `null` se vazio ou inválido), `toDisplay(kg: number, unit): number`, `fromDisplay(v: number, unit): number` e `exerciseInUse(id: string): Promise<boolean>` (em `Exercises.tsx` ou `db/schema.ts`).

Telas:
- **Exercícios:** lista agrupada por grupo, com busca por nome e formulário "Novo exercício" (nome, grupo, tipo, descanso). Excluir só aparece em `custom` e, se `exerciseInUse`, mostra o aviso "Exercício usado em fichas ou treinos".
- **Fichas:** lista com o botão "Treinar" (abre a Tarefa 7) e "Nova ficha".
- **Editor:** nome; adicionar exercício (seletor com busca); para cada exercício, séries, regra (dupla com faixa ou linear com reps), step e descanso, que começam com `defaultRule` e `defaultRestSec`; reordenar ↑/↓; remover. Salva `updatedAt`.

- [ ] **Passo 1: escrever os testes que falham:**
  - `parseNum('22,5')===22.5`, `parseNum('')===null`, `parseNum('abc')===null`, `fromDisplay(toDisplay(100,'lb'),'lb')` ≈ 100
  - `templates.test.tsx`: criar a ficha "A" com supino pela UI → `db.templates` tem 1 ficha com regra dupla 8–12
  - não permite excluir um exercício custom usado em uma ficha (o aviso aparece e o exercício continua no banco)
- [ ] **Passo 2:** rodar `npm test num templates` e confirmar que FALHA.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** rodar `npm test` e confirmar que PASSA.
- [ ] **Passo 5:** commit `feat: telas de exercícios e fichas`.

### Tarefa 7: Treino em andamento

**Arquivos:** criar `src/screens/Workout.tsx`, `src/domain/workout.ts`, `src/domain/workout.test.ts` e `src/screens/workout.test.tsx`.

**Interfaces:**
- Consome: `suggestNext`, `parseNum`, `db`.
- Produz:
```ts
export async function startWorkout(templateId: string): Promise<string>  // cria Workout com séries pré-preenchidas pela sugestão; retorna id
export async function activeWorkout(): Promise<Workout | undefined>       // sem finishedAt
export function diffFromTemplate(w: Workout, t: Template): boolean        // treino teve exercício/série a mais/menos/trocado
export function templateFromWorkout(w: Workout, t: Template): Template    // aplica estrutura do treino na ficha (mantém regras existentes)
```
- O `startWorkout` monta o histórico de cada exercício com os treinos finalizados que o contêm (os mais recentes primeiro, até 3). Cada série vem com `load`/`reps` da sugestão e com `suggested` preenchido. Se já existir um treino ativo, retorna o id dele em vez de criar outro.
- Na tela, cada exercício mostra o nome, o selo "↑ +2,5 kg" quando `deltaLoad > 0` (ou "↓" no deload) e a linha "Última: 40 kg × 12". Cada série tem os campos de carga e reps, o seletor de tipo e o check. **Toda alteração grava em `db.workouts.put`** na hora. Ações disponíveis: pular exercício, trocar exercício (seletor), adicionar exercício, adicionar série e remover série. O check chama `onSetDone(restSec)`, que a Tarefa 8 liga ao timer. Para exercícios `tempo`, o rótulo de reps é "seg".
- O botão "Finalizar" grava `finishedAt`. Se `diffFromTemplate` for verdadeiro, pergunta "Atualizar ficha com as mudanças?" e, no sim, faz `db.templates.put(templateFromWorkout(...))`. Depois vai para o Início.

- [ ] **Passo 1: escrever os testes que falham:**
  - `startWorkout` sem histórico: as séries vêm com `load 0` e `reps = repMin`
  - `startWorkout` com um treino anterior de 3×12 a 40 kg: as séries vêm com 42.5×8 e `suggested.deltaLoad === 2.5`
  - `startWorkout` com treino ativo: retorna o mesmo id e não cria outro (count de workouts = 1)
  - `diffFromTemplate` dá falso para um treino igual à ficha e verdadeiro com exercício adicionado; `templateFromWorkout` inclui o exercício novo com `defaultRule`
  - `workout.test.tsx` (**retomada**): iniciar o treino, marcar a 1ª série com "22,5" kg, desmontar o componente, montar de novo com o mesmo id → a série aparece marcada com 22.5
- [ ] **Passo 2:** rodar `npm test workout` e confirmar que FALHA.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** rodar `npm test` e confirmar que PASSA.
- [ ] **Passo 5:** commit `feat: tela de treino em andamento`.

### Tarefa 8: Timer de descanso e tela acesa

**Arquivos:** criar `src/hooks/useRestTimer.ts`, `src/hooks/useRestTimer.test.ts` e `src/hooks/useWakeLock.ts`. Modificar `src/screens/Workout.tsx`, que ganha o timer fixo no rodapé.

**Interfaces:** produz
```ts
export function useRestTimer(): { remainingSec: number | null; start(sec: number): void; add(deltaSec: number): void; stop(): void }
export function useWakeLock(active: boolean): void
```
- Guardar `endsAt = Date.now() + sec*1000` (também no `sessionStorage`, para sobreviver a um reload) e recalcular `remainingSec = ceil((endsAt - Date.now())/1000)` num `setInterval` de 250 ms e no evento `visibilitychange`. Nunca decrementar um contador.
- Quando chega a 0: `navigator.vibrate?.([300,100,300])`, bipe de 880 Hz por 0.3 s com `AudioContext` e `remainingSec = null`.
- Rodapé: tempo em mm:ss, botões "−15s", "+15s" e "Pular". O check de uma série chama `start(restSec do exercício)`.
- `useWakeLock(true)` pede `navigator.wakeLock.request('screen')` e pede de novo no `visibilitychange` quando a página volta visível. Se não houver suporte, não faz nada (sem erro).

- [ ] **Passo 1: escrever os testes que falham** (`vi.useFakeTimers()`, `vi.setSystemTime`):
  - `start(90)` e avançar 30 s → `remainingSec === 60`
  - `add(15)` depois de `start(90)` → 105; `add(-200)` → 0 e dispara o fim
  - **segundo plano:** `start(90)`, mudar o relógio do sistema +100 s sem rodar os intervalos, disparar `visibilitychange` → `remainingSec === null` e `navigator.vibrate` chamado uma vez
- [ ] **Passo 2:** rodar `npm test useRestTimer` e confirmar que FALHA.
- [ ] **Passo 3:** implementar os hooks e ligar ao `Workout.tsx`.
- [ ] **Passo 4:** rodar `npm test` e confirmar que PASSA.
- [ ] **Passo 5:** commit `feat: timer de descanso automático`.

### Tarefa 9: Corrida e Histórico

**Arquivos:** criar `src/screens/RunForm.tsx`, `src/screens/History.tsx` e `src/screens/history.test.tsx`.

**Interfaces:** consome `paceSecPerKm`, `parseNum` e `db`. O `Workout.tsx` (da Tarefa 7) também serve para editar um treino passado: com `finishedAt`, o botão "Finalizar" vira "Salvar" e não pergunta sobre a ficha.

- **Corrida:** campos de data (hoje por padrão), distância em km, tempo (inputs h, min e s), tipo (leve, intervalado ou longo) e nota. Mostra o pace ao vivo em `m:ss /km`. Valida distância > 0 e tempo > 0. Na rota `/corrida/:id` edita uma corrida e permite excluí-la (com confirmação).
- **Histórico:** lista de treinos finalizados e corridas, da mais recente para a mais antiga. Cada item mostra a data, o nome da ficha ou "Corrida", o resumo (nº de séries e volume, ou km e pace) e abre a edição. No topo, um calendário do mês marca os dias treinados (`trainingDays`). Excluir treino só com confirmação.

- [ ] **Passo 1: escrever os testes que falham:**
  - salvar uma corrida de 5 km em 25:00 → `db.runs` com `durationSec 1500` e a tela mostrando "5:00 /km"
  - o form recusa distância vazia (o botão Salvar fica desabilitado)
  - o histórico lista um treino e uma corrida em ordem de data decrescente
- [ ] **Passo 2:** rodar `npm test history` e confirmar que FALHA.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** rodar `npm test` e confirmar que PASSA.
- [ ] **Passo 5:** commit `feat: registro de corrida e histórico`.

### Tarefa 10: Tela de estatísticas

**Arquivos:** criar `src/screens/Stats.tsx` e `src/screens/stats.test.tsx`.

**Interfaces:** consome todas as funções de `stats.ts`.

São 4 seções na tela:
1. **Exercício:** seletor (só exercícios com histórico) e um `LineChart` com a série real (linha sólida) e a `projection` (linha tracejada `strokeDasharray="5 5"`, só quando não for `null`). Abaixo, os PRs.
2. **Volume da semana:** barras horizontais com as séries por grupo e navegação ← semana →.
3. **Constância:** "N semanas seguidas" e o nº de dias treinados no mês.
4. **Corrida:** barras de km por semana (8 semanas) e uma linha de pace por corrida, com projeção tracejada. No pace, menor é melhor: o eixo Y fica invertido.

Sem dados, cada seção mostra "Ainda sem dados". Os valores de carga seguem a unidade dos Ajustes.

- [ ] **Passo 1: escrever os testes que falham:**
  - banco vazio → "Ainda sem dados" nas 4 seções
  - com 4 treinos semanais de supino → aparece o elemento da projeção (`data-testid="projecao"`); com 3, ele não aparece
- [ ] **Passo 2:** rodar `npm test stats.test` e confirmar que FALHA (no jsdom, o `ResponsiveContainer` precisa de largura fixa nos testes: passar `width={360}`).
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** rodar `npm test` e confirmar que PASSA.
- [ ] **Passo 5:** commit `feat: tela de estatísticas com projeção`.

### Tarefa 11: Início, Ajustes e deploy

**Arquivos:** criar `src/screens/Home.tsx`, `src/screens/Settings.tsx`, `src/screens/home.test.tsx` e `vercel.json` (só se o build precisar; com HashRouter não precisa de rewrite).

**Interfaces:** consome `activeWorkout`, `startWorkout`, `exportAll`, `importAll`, `weeklySetsByGroup` e `trainingDays`.

- **Início:** se houver `activeWorkout`, mostra o cartão destacado "Continuar treino". Em seguida, "Treinar ficha" (lista as fichas e chama `startWorkout` → `/treino/:id`) e "Registrar corrida". Também mostra o último treino ou corrida e a semana atual (dias treinados de seg a dom e o total de séries).
- **Ajustes:** unidade kg/lb, descanso padrão (aplicado a novos exercícios da ficha), link para Exercícios, "Exportar backup" (baixa `treino-backup-YYYY-MM-DD.json` via `Blob` + `<a download>`) e "Importar backup" (`<input type=file accept=".json">` → confirmação "Isso substitui todos os dados atuais" → `importAll`, mostrando o erro ou "Backup importado").

- [ ] **Passo 1: escrever os testes que falham:**
  - com um treino ativo no banco, o Início mostra "Continuar treino" com link para `/treino/<id>`
  - sem treino ativo, esse cartão não aparece
  - trocar a unidade para lb nos Ajustes → `db.settings.get('app')` com `unit === 'lb'`
- [ ] **Passo 2:** rodar `npm test home` e confirmar que FALHA.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** rodar `npm test` e `npm run build` e confirmar que PASSAM.
- [ ] **Passo 5: verificação manual no navegador** (`npm run preview`): criar a ficha A, treinar 2 séries, conferir o timer e recarregar no meio do treino (deve retomar), finalizar, ver a sugestão na 2ª vez, registrar uma corrida e exportar/importar. Na aba Application do DevTools, conferir que o manifest e o service worker estão ativos e que o app abre offline.
- [ ] **Passo 6:** commit `feat: início e ajustes`. O deploy na Vercel (`vercel --prod`, ou conectar o repo no GitHub) **depende da confirmação do usuário**, porque publica o site.
