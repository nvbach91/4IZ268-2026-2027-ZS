/** ISO date string, e.g. "2026-12-18" */
export type DateString = string

export interface Airport {
  iata: string
  name: string
  city: string
  countryCode: string
  lat: number
  lon: number
}

export type DepartureStatus =
  | 'departed'
  | 'delayed'
  | 'boarding'
  | 'gate-open'
  | 'on-time'
  | 'cancelled'
  | 'unknown'

export interface Departure {
  /** Scheduled local time, "HH:MM" */
  time: string
  flightNumber: string
  airline: string
  destination: string
  destinationIata: string | null
  gate: string | null
  status: DepartureStatus
}

export interface Weather {
  temperature: number
  /** WMO weather code from Open-Meteo */
  weatherCode: number
  description: string
  timezone: string
}

export interface Guess {
  iata: string
  distanceKm: number
  bearingDeg: number
  /** 0–100 */
  closeness: number
}

export type GameStatus = 'playing' | 'won' | 'lost'

export type HintId = 'airlines' | 'weather' | 'country'

export interface SavedGame {
  date: DateString
  answerIata: string
  guesses: Guess[]
  status: GameStatus
}

export interface Stats {
  played: number
  wins: number
  currentStreak: number
  maxStreak: number
  /** index 0 = won in 1 guess … index 5 = won in 6 guesses */
  distribution: number[]
  /** Result per day, used by the archive calendar */
  results: Record<DateString, { status: Exclude<GameStatus, 'playing'>; guesses: number }>
}

export type ArchiveDayState = 'won' | 'lost' | 'not-played' | 'today' | 'unavailable'
