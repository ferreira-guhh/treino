import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Settings } from './schema'

const DEFAULT: Settings = { id: 'app', unit: 'kg', defaultRestSec: 90 }

export function useSettings(): Settings {
  return useLiveQuery(() => db.settings.get('app'), []) ?? DEFAULT
}

export function useExercises() {
  return useLiveQuery(() => db.exercises.orderBy('name').toArray(), []) ?? []
}

export async function exerciseInUse(id: string): Promise<boolean> {
  const inTemplate = await db.templates.filter(t => t.exercises.some(e => e.exerciseId === id)).count()
  if (inTemplate) return true
  return (await db.workouts.filter(w => w.exercises.some(e => e.exerciseId === id)).count()) > 0
}
