<script setup lang="ts">
import { HINTS } from '@/config'
import { localTime } from '@/services/openMeteo'
import { useAirportsStore } from '@/stores/airports'
import { useGameStore } from '@/stores/game'
import HintItem from './HintItem.vue'

const game = useGameStore()
const airports = useAirportsStore()
</script>

<template>
  <ul class="flex flex-col gap-2">
    <HintItem
      v-for="hint in HINTS"
      :key="hint.id"
      :label="hint.label"
      :after-guess="hint.afterGuess"
      :unlocked="game.unlockedHints.has(hint.id)"
    >
      <template v-if="hint.id === 'airlines'">
        {{ game.airlines.join(', ') || 'No airline data' }}
      </template>
      <template v-else-if="hint.id === 'weather'">
        <template v-if="game.weather">
          {{ localTime(game.weather.timezone) }} · {{ game.weather.temperature }} °C · {{ game.weather.description }}
        </template>
        <template v-else>Loading…</template>
      </template>
      <template v-else-if="hint.id === 'country' && game.answer">
        {{ airports.countryName(game.answer.countryCode) }}
      </template>
    </HintItem>
  </ul>
</template>
