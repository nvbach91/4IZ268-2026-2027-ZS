<script setup lang="ts">
import { computed } from 'vue'
import AppLoader from '@/components/ui/AppLoader.vue'
import ErrorMessage from '@/components/ui/ErrorMessage.vue'
import { BOARD_MAX_ROWS } from '@/config'
import { useGameStore } from '@/stores/game'
import { localTime } from '@/services/openMeteo'
import BoardRow from './BoardRow.vue'

const game = useGameStore()

const rows = computed(() => game.departures.slice(0, BOARD_MAX_ROWS))

// Only shown once the "Local time & weather" hint is unlocked – otherwise it would give it away.
const weatherLabel = computed(() => {
  const w = game.weather
  if (!w || !game.unlockedHints.has('weather')) return null
  return `Local time ${localTime(w.timezone)} · ${w.temperature} °C · ${w.description}`
})
</script>

<template>
  <section class="rounded-xl bg-neutral-900 p-4 font-mono text-neutral-100 md:px-6 md:py-5">
    <header class="mb-2 flex items-baseline gap-4">
      <h2 class="flex-1 text-lg font-bold tracking-[0.3em] md:text-2xl">DEPARTURES</h2>
      <p v-if="weatherLabel" class="text-right text-[11px] uppercase md:text-xs">{{ weatherLabel }}</p>
    </header>

    <AppLoader v-if="game.boardLoading" label="Loading departures…" />
    <ErrorMessage v-else-if="game.boardError" :message="game.boardError" retry @retry="game.loadBoard" />
    <p v-else-if="!rows.length" class="py-10 text-center text-sm">No departures found for this day.</p>

    <table v-else class="w-full table-fixed text-xs md:text-sm">
      <thead class="hidden text-left text-[10px] tracking-widest text-neutral-400 md:table-header-group">
        <tr>
          <th class="w-[13%] pb-1 font-normal">TIME</th>
          <th class="w-[18%] pb-1 font-normal">FLIGHT</th>
          <th class="pb-1 font-normal">DESTINATION</th>
          <th class="w-[21%] pb-1 text-right font-normal">STATUS</th>
        </tr>
      </thead>
      <tbody>
        <BoardRow v-for="d in rows" :key="d.flightNumber + d.time" :departure="d" />
      </tbody>
    </table>
  </section>
</template>
