const EARTH_RADIUS_KM = 6371
/** Half of Earth's circumference – the furthest two points can be apart. */
const MAX_DISTANCE_KM = Math.PI * EARTH_RADIUS_KM

interface LatLon {
  lat: number
  lon: number
}

const toRad = (deg: number) => (deg * Math.PI) / 180
const toDeg = (rad: number) => (rad * 180) / Math.PI

/** Great-circle distance in km (haversine formula). */
export function distanceKm(a: LatLon, b: LatLon): number {
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}

/** Initial bearing from a to b in degrees (0 = north, 90 = east). */
export function bearingDeg(a: LatLon, b: LatLon): number {
  const φ1 = toRad(a.lat)
  const φ2 = toRad(b.lat)
  const Δλ = toRad(b.lon - a.lon)
  const y = Math.sin(Δλ) * Math.cos(φ2)
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ)
  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

/** 100 % = same place, 0 % = opposite side of the planet. */
export function closenessPercent(km: number): number {
  return Math.round(Math.max(0, 1 - km / MAX_DISTANCE_KM) * 100)
}
