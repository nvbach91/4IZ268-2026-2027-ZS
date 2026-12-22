import { APP_NAME, MAX_GUESSES } from '@/config'
import type { DateString, GameStatus, Guess } from '@/types'
import { gameNumber } from './date'

/** Square for one guess, shaded by closeness. */
export function closenessSquare(closeness: number): string {
  if (closeness === 100) return '🟩'
  if (closeness >= 90) return '🟨'
  if (closeness >= 70) return '🟧'
  return '⬜'
}

export function buildShareText(date: DateString, guesses: Guess[], status: GameStatus): string {
  const score = status === 'won' ? guesses.length : 'X'
  const squares = guesses.map((g) => closenessSquare(g.closeness)).join('')
  return `${APP_NAME} #${gameNumber(date)} · ${score}/${MAX_GUESSES}\n${squares}\n${location.origin}${import.meta.env.BASE_URL}`
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
