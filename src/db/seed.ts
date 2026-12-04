import { db, type Exercise, type ExerciseKind, type MuscleGroup } from './schema'

const LOWER: MuscleGroup[] = ['pernas', 'gluteos', 'panturrilha']
// [id, nome, grupo, tipo, composto?]
const LIST: [string, string, MuscleGroup, ExerciseKind, boolean?][] = [
  ['supino-reto', 'Supino reto', 'peito', 'carga', true],
  ['supino-inclinado', 'Supino inclinado', 'peito', 'carga', true],
  ['supino-halteres', 'Supino com halteres', 'peito', 'carga', true],
  ['crucifixo', 'Crucifixo', 'peito', 'carga'],
  ['crossover', 'Crossover', 'peito', 'carga'],
  ['peck-deck', 'Peck deck', 'peito', 'carga'],
  ['flexao', 'Flexão', 'peito', 'corporal'],
  ['paralela', 'Paralela (mergulho)', 'triceps', 'corporal', true],
  ['barra-fixa', 'Barra fixa', 'costas', 'corporal', true],
  ['chin-up', 'Barra supinada (chin-up)', 'costas', 'corporal', true],
  ['puxada-frente', 'Puxada frontal', 'costas', 'carga', true],
  ['remada-curvada', 'Remada curvada', 'costas', 'carga', true],
  ['remada-baixa', 'Remada baixa', 'costas', 'carga', true],
  ['remada-unilateral', 'Remada unilateral', 'costas', 'carga'],
  ['remada-australiana', 'Remada australiana', 'costas', 'corporal'],
  ['pulldown', 'Pulldown', 'costas', 'carga'],
  ['levantamento-terra', 'Levantamento terra', 'costas', 'carga', true],
  ['desenvolvimento', 'Desenvolvimento', 'ombros', 'carga', true],
  ['desenvolvimento-halteres', 'Desenvolvimento com halteres', 'ombros', 'carga', true],
  ['elevacao-lateral', 'Elevação lateral', 'ombros', 'carga'],
  ['elevacao-frontal', 'Elevação frontal', 'ombros', 'carga'],
  ['crucifixo-inverso', 'Crucifixo inverso', 'ombros', 'carga'],
  ['face-pull', 'Face pull', 'ombros', 'carga'],
  ['flexao-pike', 'Flexão pike', 'ombros', 'corporal'],
  ['rosca-direta', 'Rosca direta', 'biceps', 'carga'],
  ['rosca-alternada', 'Rosca alternada', 'biceps', 'carga'],
  ['rosca-martelo', 'Rosca martelo', 'biceps', 'carga'],
  ['rosca-scott', 'Rosca Scott', 'biceps', 'carga'],
  ['triceps-pulley', 'Tríceps pulley', 'triceps', 'carga'],
  ['triceps-testa', 'Tríceps testa', 'triceps', 'carga'],
  ['triceps-frances', 'Tríceps francês', 'triceps', 'carga'],
  ['flexao-diamante', 'Flexão diamante', 'triceps', 'corporal'],
  ['agachamento', 'Agachamento livre', 'pernas', 'carga', true],
  ['agachamento-corporal', 'Agachamento (peso corporal)', 'pernas', 'corporal'],
  ['leg-press', 'Leg press', 'pernas', 'carga', true],
  ['hack', 'Agachamento hack', 'pernas', 'carga', true],
  ['cadeira-extensora', 'Cadeira extensora', 'pernas', 'carga'],
  ['mesa-flexora', 'Mesa flexora', 'pernas', 'carga'],
  ['cadeira-flexora', 'Cadeira flexora', 'pernas', 'carga'],
  ['stiff', 'Stiff', 'pernas', 'carga', true],
  ['afundo', 'Afundo', 'pernas', 'corporal'],
  ['bulgaro', 'Agachamento búlgaro', 'pernas', 'carga'],
  ['pistol', 'Agachamento pistol', 'pernas', 'corporal'],
  ['elevacao-pelvica', 'Elevação pélvica', 'gluteos', 'carga', true],
  ['abducao', 'Cadeira abdutora', 'gluteos', 'carga'],
  ['gluteo-cabo', 'Glúteo no cabo', 'gluteos', 'carga'],
  ['panturrilha-pe', 'Panturrilha em pé', 'panturrilha', 'carga'],
  ['panturrilha-sentado', 'Panturrilha sentado', 'panturrilha', 'carga'],
  ['abdominal', 'Abdominal', 'abdomen', 'corporal'],
  ['elevacao-pernas', 'Elevação de pernas', 'abdomen', 'corporal'],
  ['abdominal-cabo', 'Abdominal no cabo', 'abdomen', 'carga'],
  ['prancha', 'Prancha', 'abdomen', 'tempo'],
  ['prancha-lateral', 'Prancha lateral', 'abdomen', 'tempo'],
  ['l-sit', 'L-sit', 'abdomen', 'tempo'],
  ['hollow', 'Hollow hold', 'abdomen', 'tempo'],
  ['dead-hang', 'Dead hang', 'antebraco', 'tempo'],
  ['rosca-punho', 'Rosca de punho', 'antebraco', 'carga'],
]

export const SEED_EXERCISES: Exercise[] = LIST.map(([id, name, group, kind, compound]) => ({
  id, name, group, kind, lowerBody: LOWER.includes(group), custom: false,
  defaultRestSec: kind === 'tempo' ? 60 : compound ? 120 : 90,
}))

export async function ensureSeed(): Promise<void> {
  await db.transaction('rw', db.exercises, db.settings, async () => {
    if ((await db.exercises.count()) === 0) await db.exercises.bulkAdd(SEED_EXERCISES)
    if (!(await db.settings.get('app'))) await db.settings.add({ id: 'app', unit: 'kg', defaultRestSec: 90 })
  })
}
