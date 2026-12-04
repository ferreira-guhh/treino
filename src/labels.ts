import type { ExerciseKind, MuscleGroup, RunType, SetType } from './db/schema'

export const GROUP_LABEL: Record<MuscleGroup, string> = {
  peito: 'Peito', costas: 'Costas', ombros: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps',
  pernas: 'Pernas', gluteos: 'Glúteos', abdomen: 'Abdômen', panturrilha: 'Panturrilha', antebraco: 'Antebraço',
}
export const KIND_LABEL: Record<ExerciseKind, string> = { carga: 'Com carga', corporal: 'Peso corporal', tempo: 'Por tempo' }
export const SET_LABEL: Record<SetType, string> = { normal: 'Normal', aquecimento: 'Aquec.', drop: 'Drop', falha: 'Falha' }
export const RUN_LABEL: Record<RunType, string> = { leve: 'Leve', intervalado: 'Intervalado', longo: 'Longo' }
