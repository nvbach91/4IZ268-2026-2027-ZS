import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { HINTS, MAX_GUESSES } from '@/config'
import { fetchDepartures } from '@/services/aerodatabox'
import { fetchWeather } from '@/services/openMeteo'
import { airportOfDay } from '@/utils/daily'
import { bearingDeg, closenessPercent, distanceKm } from '@/utils/geo'
import { load, save, storageKeys } from '@/utils/storage'
import type { DateString, Departure, GameStatus, Guess, SavedGame, Weather } from '@/types'
import { useAirportsStore } from './airports'
import { useStatsStore } from './stats'

/** State of the game for the currently opened date. */
export const useGameStore = defineStore('game', () => {
  const airports = useAirportsStore()
  const statsStore = useStatsStore()

  const date = ref<DateString | null>(null)
  const answerIata = ref<string | null>(null)
  const guesses = ref<Guess[]>([])
  const status = ref<GameStatus>('playing')

  const departures = ref<Departure[]>([])
  const boardLoading = ref(false)
  const boardError = ref<string | null>(null)

  const weather = ref<Weather | null>(null)

  const answer = computed(() => (answerIata.value ? airports.find(answerIata.value) : undefined))
  const isOver = computed(() => status.value !== 'playing')
  const guessesLeft = computed(() => MAX_GUESSES - guesses.value.length)

  const unlockedHints = computed(
    () => new Set(HINTS.filter((h) => isOver.value || guesses.value.length >= h.afterGuess).map((h) => h.id)),
  )

  const airlines = computed(() => [...new Set(departures.value.map((d) => d.airline).filter(Boolean))].sort())

  /** Opens a game for a date: restores saved progress, loads the board. */
  async function start(newDate: DateString) {
    date.value = newDate
    answerIata.value = airportOfDay(newDate)
    weather.value = null

    const saved = load<SavedGame | null>(storageKeys.game(newDate), null)
    guesses.value = saved?.guesses ?? []
    status.value = saved?.status ?? 'playing'

    await loadBoard()
  }

  async function loadBoard() {
    if (!date.value || !answerIata.value) return
    const cacheKey = storageKeys.board(date.value)
    const cached = load<Departure[] | null>(cacheKey, null)
    if (cached) {
      departures.value = cached
      return
    }

    boardLoading.value = true
    boardError.value = null
    departures.value = []
    try {
      const result = await fetchDepartures(answerIata.value, date.value)
      departures.value = result
      if (result.length) save(cacheKey, result)
    } catch {
      boardError.value = 'Could not load the departure board. Please try again later.'
    } finally {
      boardLoading.value = false
    }
  }

  async function loadWeather() {
    if (weather.value || !answer.value) return
    try {
      weather.value = await fetchWeather(answer.value.lat, answer.value.lon)
    } catch {
      // Hint just stays empty; not critical for the game.
    }
  }

  /** Returns an error message, or null if the guess was accepted. */
  function submitGuess(iata: string): string | null {
    if (isOver.value) return 'The game is over.'
    const guessed = airports.find(iata)
    if (!guessed) return 'Unknown airport. Pick one from the list.'
    if (guesses.value.some((g) => g.iata === guessed.iata)) return 'You already guessed this airport.'
    if (!answer.value) return 'Game is not ready yet.'

    const km = distanceKm(guessed, answer.value)
    guesses.value.push({
      iata: guessed.iata,
      distanceKm: Math.round(km),
      bearingDeg: bearingDeg(guessed, answer.value),
      closeness: closenessPercent(km),
    })

    if (guessed.iata === answer.value.iata) status.value = 'won'
    else if (guesses.value.length >= MAX_GUESSES) status.value = 'lost'

    if (status.value !== 'playing' && date.value) {
      statsStore.recordResult(date.value, status.value, guesses.value.length)
    }
    return null
  }

  // Save progress whenever it changes.
  watch([guesses, status], () => {
    if (!date.value || !answerIata.value) return
    save<SavedGame>(storageKeys.game(date.value), {
      date: date.value,
      answerIata: answerIata.value,
      guesses: guesses.value,
      status: status.value,
    })
  }, { deep: true })

  // Fetch weather once its hint is unlocked (also for restored games and after airports load).
  watch(
    () => [answer.value, unlockedHints.value.has('weather')] as const,
    ([ans, unlocked]) => {
      if (ans && unlocked) loadWeather()
    },
    { immediate: true },
  )

  return {
    date, answer, guesses, status, isOver, guessesLeft, unlockedHints,
    departures, boardLoading, boardError, airlines, weather,
    start, loadBoard, submitGuess,
  }
})
