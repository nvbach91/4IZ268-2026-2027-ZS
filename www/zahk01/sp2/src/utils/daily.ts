import { DAILY_POOL } from '@/data/dailyPool'
import type { DateString } from '@/types'
import { dayIndex } from './date'

/** Small deterministic integer hash (mulberry32 step), so consecutive days aren't neighbours in the pool. */
function hash(n: number): number {
  let t = (n + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return (t ^ (t >>> 14)) >>> 0
}

/** IATA code of the airport for a given day. Same for every player. */
export function airportOfDay(date: DateString): string {
  return DAILY_POOL[hash(dayIndex(date)) % DAILY_POOL.length]!
}
