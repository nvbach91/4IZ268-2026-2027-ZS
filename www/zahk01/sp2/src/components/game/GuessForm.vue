<script setup lang="ts">
import { ref } from 'vue'
import AppPanel from '@/components/ui/AppPanel.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { MAX_GUESSES } from '@/config'
import { useGameStore } from '@/stores/game'
import type { Airport } from '@/types'
import AirportAutocomplete from './AirportAutocomplete.vue'
import AttemptDots from './AttemptDots.vue'

const game = useGameStore()

const query = ref('')
const selected = ref<Airport | null>(null)
const error = ref<string | null>(null)

function submit() {
  if (!selected.value) {
    error.value = 'Pick an airport from the suggestions.'
    return
  }
  error.value = game.submitGuess(selected.value.iata)
  if (!error.value) {
    query.value = ''
    selected.value = null
  }
}
</script>

<template>
  <AppPanel title="Which airport is this?">
    <template #actions>
      <span class="text-xs text-neutral-500">Guess {{ game.guesses.length + 1 }} of {{ MAX_GUESSES }}</span>
      <AttemptDots class="hidden sm:flex" :used="game.guesses.length" />
    </template>

    <form class="flex gap-2" @submit.prevent="submit">
      <AirportAutocomplete
        v-model="query"
        @select="(a) => ((selected = a), (error = null))"
        @update:model-value="selected = null"
      />
      <BaseButton variant="primary" type="submit">Guess</BaseButton>
    </form>

    <p class="mt-2 text-xs" :class="error ? 'text-red-600' : 'text-neutral-500'" aria-live="polite">
      {{ error ?? 'Type an airport name, city or IATA code' }}
    </p>
  </AppPanel>
</template>
