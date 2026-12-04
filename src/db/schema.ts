import Dexie, { type EntityTable } from 'dexie'

export type MuscleGroup = 'peito' | 'costas' | 'ombros' | 'biceps' | 'triceps' | 'pernas' | 'gluteos' | 'abdomen' | 'panturrilha' | 'antebraco'
export type ExerciseKind = 'carga' | 'corporal' | 'tempo'
export interface Exercise { id: string; name: string; group: MuscleGroup; kind: ExerciseKind; lowerBody: boolean; defaultRestSec: number; custom: boolean }
export type ProgressionRule =
  | { type: 'dupla'; repMin: number; repMax: number; step: number }
  | { type: 'linear'; reps: number; step: number }
export interface TemplateExercise { exerciseId: string; sets: number; rule: ProgressionRule; restSec: number }
export interface Template { id: string; name: string; exercises: TemplateExercise[]; updatedAt: string }
export type SetType = 'normal' | 'aquecimento' | 'drop' | 'falha'
export interface WorkoutSet { load: number; reps: number; type: SetType; done: boolean; suggested?: { load: number; reps: number; deltaLoad: number } }
export interface WorkoutExercise { exerciseId: string; rule?: ProgressionRule; restSec: number; sets: WorkoutSet[] }
export interface Workout { id: string; templateId?: string; startedAt: string; finishedAt?: string; exercises: WorkoutExercise[] }
export type RunType = 'leve' | 'intervalado' | 'longo'
export interface Run { id: string; date: string; distanceKm: number; durationSec: number; type: RunType; note?: string }
export interface Settings { id: 'app'; unit: 'kg' | 'lb'; defaultRestSec: number }

export const MUSCLE_GROUPS: MuscleGroup[] = ['peito', 'costas', 'ombros', 'biceps', 'triceps', 'pernas', 'gluteos', 'abdomen', 'panturrilha', 'antebraco']

export class AppDB extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>
  templates!: EntityTable<Template, 'id'>
  workouts!: EntityTable<Workout, 'id'>
  runs!: EntityTable<Run, 'id'>
  settings!: EntityTable<Settings, 'id'>
  constructor() {
    super('treino')
    this.version(1).stores({ exercises: 'id,name', templates: 'id', workouts: 'id,startedAt,finishedAt', runs: 'id,date', settings: 'id' })
  }
}

export const db = new AppDB()
export const newId = () => crypto.randomUUID()
