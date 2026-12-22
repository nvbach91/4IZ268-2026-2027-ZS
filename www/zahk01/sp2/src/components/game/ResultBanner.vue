<script setup lang="ts">
import { MAX_GUESSES } from '@/config'
import { useAirportsStore } from '@/stores/airports'
import { useGameStore } from '@/stores/game'

const game = useGameStore()
const airports = useAirportsStore()
</script>

<template>
  <section class="flex flex-col gap-1 rounded-lg border-2 border-primary px-4 py-3 sm:flex-row sm:items-baseline sm:gap-4">
    <h2 class="text-2xl font-bold">
      {{ game.status === 'won' ? `You got it in ${game.guesses.length}/${MAX_GUESSES}!` : 'Out of guesses' }}
    </h2>
    <p v-if="game.answer" class="text-sm text-neutral-600">
      It was {{ game.answer.name }} · {{ game.answer.iata }} · {{ airports.countryName(game.answer.countryCode) }}
    </p>
  </section>
</template>
