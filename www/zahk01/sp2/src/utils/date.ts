import { START_DATE } from '@/config'
import type { DateString } from '@/types'

const DAY_MS = 24 * 60 * 60 * 1000

/** Today's date in the player's local timezone, as YYYY-MM-DD. */
export function today(): DateString {
  return toDateString(new Date())
}

export function toDateString(d: Date): DateString {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Parses YYYY-MM-DD as a UTC date (avoids DST issues when counting days). */
function parseUtc(date: DateString): number {
  const [y, m, d] = date.split('-').map(Number)
  return Date.UTC(y!, m! - 1, d!)
}

export function isValidDate(date: string): date is DateString {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const ms = parseUtc(date)
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(date)
}

/** Whole days between START_DATE and `date`. */
export function dayIndex(date: DateString): number {
  return Math.round((parseUtc(date) - parseUtc(START_DATE)) / DAY_MS)
}

/** Game number shown in the share text, #1 = START_DATE. */
export function gameNumber(date: DateString): number {
  return dayIndex(date) + 1
}

/** Can this date be played? (between START_DATE and today) */
export function isPlayable(date: DateString): boolean {
  return isValidDate(date) && date >= START_DATE && date <= today()
}

/** Milliseconds until local midnight (next airport). */
export function msUntilMidnight(now = new Date()): number {
  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 0)
  return midnight.getTime() - now.getTime()
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = String(Math.floor(total / 3600)).padStart(2, '0')
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0')
  const s = String(total % 60).padStart(2, '0')
  return `${h}:${m}:${s}`
}

/** "Tuesday 11.12.2026" */
export function formatLongDate(date: DateString): string {
  const [y, m, d] = date.split('-').map(Number)
  const weekday = new Date(y!, m! - 1, d!).toLocaleDateString('en-GB', { weekday: 'long' })
  return `${weekday} ${d}.${m}.${y}`
}

/**
 * Calendar grid for a month ("YYYY-MM"), weeks starting on Monday.
 * Blank cells are `null`.
 */
export function monthGrid(month: string): (DateString | null)[][] {
  const [y, m] = month.split('-').map(Number)
  const first = new Date(y!, m! - 1, 1)
  const daysInMonth = new Date(y!, m!, 0).getDate()
  const leading = (first.getDay() + 6) % 7 // Monday = 0

  const cells: (DateString | null)[] = Array(leading).fill(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(toDateString(new Date(y!, m! - 1, d)))
  while (cells.length % 7) cells.push(null)

  const weeks: (DateString | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y!, m! - 1 + delta, 1)
  return toDateString(d).slice(0, 7)
}
