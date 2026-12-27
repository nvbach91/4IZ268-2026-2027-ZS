import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { MAX_GUESSES } from '@/config'
import { load, save, storageKeys } from '@/utils/storage'
import type { DateString, GameStatus, Stats } from '@/types'

const emptyStats = (): Stats => ({
  played: 0,
  wins: 0,
  currentStreak: 0,
  maxStreak: 0,
  distribution: Array(MAX_GUESSES).fill(0),
  results: {},
})

export const useStatsStore = defineStore('stats', () => {
  const stats = ref<Stats>(load(storageKeys.stats, emptyStats()))

  watch(stats, (value) => save(storageKeys.stats, value), { deep: true })

  const winPercent = computed(() =>
    stats.value.played ? Math.round((stats.value.wins / stats.value.played) * 100) : 0,
  )

  /** Call once when a game ends. */
  function recordResult(date: DateString, status: Exclude<GameStatus, 'playing'>, guesses: number) {
    const s = stats.value
    if (s.results[date]) return // already recorded

    s.results[date] = { status, guesses }
    s.played++
    if (status === 'won') {
      s.wins++
      s.distribution[guesses - 1]!++
      s.currentStreak++
      s.maxStreak = Math.max(s.maxStreak, s.currentStreak)
    } else {
      s.currentStreak = 0
    }
    // TODO: decide whether archive games should count towards the streak
  }

  return { stats, winPercent, recordResult }
})
