import { AERODATABOX_HOST, BOARD_WINDOWS } from '@/config'
import type { DateString, Departure, DepartureStatus } from '@/types'

/**
 * AeroDataBox FIDS endpoint:
 * GET /flights/airports/iata/{code}/{fromLocal}/{toLocal}
 * https://doc.aerodatabox.com/
 */

interface ApiDeparture {
  number: string
  status: string
  airline?: { name?: string }
  movement: {
    airport: { iata?: string; name: string }
    scheduledTime?: { local: string }
    gate?: string
  }
}

interface ApiResponse {
  departures?: ApiDeparture[]
}

const STATUS_MAP: Record<string, DepartureStatus> = {
  Departed: 'departed',
  EnRoute: 'departed',
  Approaching: 'departed',
  Arrived: 'departed',
  Delayed: 'delayed',
  Boarding: 'boarding',
  GateClosed: 'boarding',
  CheckIn: 'gate-open',
  Expected: 'on-time',
  Canceled: 'cancelled',
  CanceledUncertain: 'cancelled',
}

function mapDeparture(d: ApiDeparture): Departure {
  return {
    // "2026-12-18 06:10+01:00" → "06:10"
    time: d.movement.scheduledTime?.local.slice(11, 16) ?? '--:--',
    flightNumber: d.number,
    airline: d.airline?.name ?? '',
    destination: d.movement.airport.name,
    destinationIata: d.movement.airport.iata ?? null,
    gate: d.movement.gate ?? null,
    status: STATUS_MAP[d.status] ?? 'unknown',
  }
}

async function fetchWindow(iata: string, date: DateString, from: string, to: string): Promise<Departure[]> {
  const key = import.meta.env.VITE_RAPIDAPI_KEY
  if (!key) throw new Error('Missing VITE_RAPIDAPI_KEY')

  const params = new URLSearchParams({
    direction: 'Departure',
    withLeg: 'false',
    withCancelled: 'true',
    withCodeshared: 'false',
    withCargo: 'false',
    withPrivate: 'false',
  })
  const url = `https://${AERODATABOX_HOST}/flights/airports/iata/${iata}/${date}T${from}/${date}T${to}?${params}`

  const res = await fetch(url, {
    headers: { 'X-RapidAPI-Key': key, 'X-RapidAPI-Host': AERODATABOX_HOST },
  })
  if (res.status === 204) return [] // no flights in that window
  if (!res.ok) throw new Error(`AeroDataBox error ${res.status}`)

  const data = (await res.json()) as ApiResponse
  return (data.departures ?? []).map(mapDeparture)
}

export async function fetchDepartures(iata: string, date: DateString): Promise<Departure[]> {
  const results = await Promise.all(BOARD_WINDOWS.map(([from, to]) => fetchWindow(iata, date, from, to)))
  return results.flat().sort((a, b) => a.time.localeCompare(b.time))
}
