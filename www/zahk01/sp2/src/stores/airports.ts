import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import Fuse from 'fuse.js'
import { fetchAirports, fetchCountries } from '@/services/airports'
import type { Airport } from '@/types'

/** Airport list (OurAirports), country names and the autocomplete index. */
export const useAirportsStore = defineStore('airports', () => {
  const airports = shallowRef<Airport[]>([])
  const countries = shallowRef(new Map<string, string>())
  const loading = ref(false)
  const error = ref<string | null>(null)

  const byIata = computed(() => new Map(airports.value.map((a) => [a.iata, a])))

  const fuse = computed(
    () =>
      new Fuse(airports.value, {
        keys: [
          { name: 'iata', weight: 3 },
          { name: 'city', weight: 2 },
          { name: 'name', weight: 1 },
        ],
        threshold: 0.3,
      }),
  )

  async function load() {
    if (airports.value.length || loading.value) return
    loading.value = true
    error.value = null
    try {
      ;[airports.value, countries.value] = await Promise.all([fetchAirports(), fetchCountries()])
    } catch {
      error.value = 'Could not load airport data.'
    } finally {
      loading.value = false
    }
  }

  function find(iata: string): Airport | undefined {
    return byIata.value.get(iata.toUpperCase())
  }

  function search(query: string, limit = 8): Airport[] {
    if (query.trim().length < 2) return []
    return fuse.value.search(query, { limit }).map((r) => r.item)
  }

  function countryName(code: string): string {
    return countries.value.get(code) ?? code
  }

  return { airports, loading, error, load, find, search, countryName }
})
