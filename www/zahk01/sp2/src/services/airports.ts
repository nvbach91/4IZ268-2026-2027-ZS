import Papa from 'papaparse'
import type { Airport } from '@/types'

const BASE = import.meta.env.BASE_URL

/** Downloads and parses a CSV from /public/data with a header row. */
function fetchCsv<T>(file: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<T>(`${BASE}data/${file}`, {
      download: true,
      header: true,
      skipEmptyLines: true,
      complete: (result) => resolve(result.data),
      error: (err) => reject(err),
    })
  })
}

interface AirportRow {
  iata: string
  name: string
  city: string
  country: string
  lat: string
  lon: string
}

interface CountryRow {
  code: string
  name: string
}

export async function fetchAirports(): Promise<Airport[]> {
  const rows = await fetchCsv<AirportRow>('airports.csv')
  return rows.map((r) => ({
    iata: r.iata,
    name: r.name,
    city: r.city,
    countryCode: r.country,
    lat: Number(r.lat),
    lon: Number(r.lon),
  }))
}

export async function fetchCountries(): Promise<Map<string, string>> {
  const rows = await fetchCsv<CountryRow>('countries.csv')
  return new Map(rows.map((r) => [r.code, r.name]))
}
