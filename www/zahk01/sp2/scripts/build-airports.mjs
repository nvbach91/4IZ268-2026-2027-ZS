/**
 * Downloads OurAirports data and writes trimmed CSVs to public/data/.
 * Run with: npm run data:airports
 *
 * Source: https://ourairports.com/data/
 */
import { writeFile, mkdir } from 'node:fs/promises'
import Papa from 'papaparse'

const SOURCE = 'https://davidmegginson.github.io/ourairports-data'
const OUT_DIR = new URL('../public/data/', import.meta.url)

async function download(file) {
  const res = await fetch(`${SOURCE}/${file}`)
  if (!res.ok) throw new Error(`Failed to download ${file}: ${res.status}`)
  return Papa.parse(await res.text(), { header: true, skipEmptyLines: true }).data
}

const [airports, countries] = await Promise.all([download('airports.csv'), download('countries.csv')])

const trimmedAirports = airports
  .filter(
    (a) =>
      /^[A-Z]{3}$/.test(a.iata_code) &&
      a.scheduled_service === 'yes' &&
      (a.type === 'large_airport' || a.type === 'medium_airport'),
  )
  .map((a) => ({
    iata: a.iata_code,
    name: a.name,
    city: a.municipality,
    country: a.iso_country,
    lat: Number(a.latitude_deg).toFixed(4),
    lon: Number(a.longitude_deg).toFixed(4),
  }))
  .sort((a, b) => a.iata.localeCompare(b.iata))

const trimmedCountries = countries.map((c) => ({ code: c.code, name: c.name }))

await mkdir(OUT_DIR, { recursive: true })
await writeFile(new URL('airports.csv', OUT_DIR), Papa.unparse(trimmedAirports) + '\n')
await writeFile(new URL('countries.csv', OUT_DIR), Papa.unparse(trimmedCountries) + '\n')
