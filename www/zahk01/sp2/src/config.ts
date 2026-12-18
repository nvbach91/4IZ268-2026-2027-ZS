import type { HintId } from '@/types'

export const APP_NAME = 'Airportle'

export const MAX_GUESSES = 6

/** Game #1 is played on this date. Archive does not go further back. */
export const START_DATE = '2026-12-01'

/**
 * Local-time windows for the departure board.
 * AeroDataBox allows max 12 h per request, so the day is split in two.
 */
export const BOARD_WINDOWS: ReadonlyArray<readonly [from: string, to: string]> = [
  ['06:00', '13:59'],
  ['14:00', '21:00'],
]

/** Max number of rows shown on the board. */
export const BOARD_MAX_ROWS = 15

/** Hint is unlocked once the player has made at least `afterGuess` guesses. */
export const HINTS: ReadonlyArray<{ id: HintId; label: string; afterGuess: number }> = [
  { id: 'airlines', label: 'Airlines', afterGuess: 1 },
  { id: 'weather', label: 'Local time & weather', afterGuess: 2 },
  { id: 'country', label: 'Country', afterGuess: 3 },
]

export const AERODATABOX_HOST = 'aerodatabox.p.rapidapi.com'
export const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast'
