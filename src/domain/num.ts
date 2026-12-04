const LB = 2.20462

/** Aceita "22,5" ou "22.5"; vazio ou inválido → null. */
export function parseNum(s: string): number | null {
  const t = s.trim().replace(',', '.')
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

export const toDisplay = (kg: number, unit: 'kg' | 'lb') => (unit === 'lb' ? kg * LB : kg)
export const fromDisplay = (v: number, unit: 'kg' | 'lb') => (unit === 'lb' ? v / LB : v)
/** Número para a tela: 1 casa, vírgula decimal. */
export const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')
/** Segundos → "m:ss" (ou "h:mm:ss"). */
export function fmtTime(sec: number): string {
  const s = Math.round(sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}
