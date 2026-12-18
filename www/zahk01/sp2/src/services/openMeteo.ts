import { OPEN_METEO_URL } from '@/config'
import type { Weather } from '@/types'

/** https://open-meteo.com/en/docs */
interface ApiResponse {
  timezone: string
  current: { temperature_2m: number; weather_code: number }
}

/** Short labels for WMO weather codes. */
function describe(code: number): string {
  if (code === 0) return 'Clear'
  if (code <= 2) return 'Partly cloudy'
  if (code === 3) return 'Cloudy'
  if (code <= 48) return 'Fog'
  if (code <= 57) return 'Drizzle'
  if (code <= 67) return 'Rain'
  if (code <= 77) return 'Snow'
  if (code <= 82) return 'Showers'
  if (code <= 86) return 'Snow showers'
  return 'Thunderstorm'
}

export async function fetchWeather(lat: number, lon: number): Promise<Weather> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: 'temperature_2m,weather_code',
    timezone: 'auto',
  })
  const res = await fetch(`${OPEN_METEO_URL}?${params}`)
  if (!res.ok) throw new Error(`Open-Meteo error ${res.status}`)

  const data = (await res.json()) as ApiResponse
  return {
    temperature: Math.round(data.current.temperature_2m),
    weatherCode: data.current.weather_code,
    description: describe(data.current.weather_code),
    timezone: data.timezone,
  }
}

/** Current local time ("HH:MM") in an IANA timezone. */
export function localTime(timezone: string): string {
  return new Date().toLocaleTimeString('en-GB', { timeZone: timezone, hour: '2-digit', minute: '2-digit' })
}
