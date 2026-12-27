<script setup lang="ts">
import { useGameStore } from '@/stores/game'
import GuessRow from './GuessRow.vue'

const game = useGameStore()
</script>

<template>
  <p v-if="!game.guesses.length" class="text-sm text-neutral-500">
    No guesses yet. Each wrong guess unlocks a hint.
  </p>
  <ol v-else class="flex flex-col gap-3">
    <GuessRow v-for="(g, i) in game.guesses" :key="g.iata" :guess="g" :index="i" />
  </ol>
</template>
