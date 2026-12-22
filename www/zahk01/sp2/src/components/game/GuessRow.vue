<script setup lang="ts">
import { computed } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faArrowUp, faCheck } from '@fortawesome/free-solid-svg-icons'
import { useAirportsStore } from '@/stores/airports'
import type { Guess } from '@/types'

const props = defineProps<{ guess: Guess; index: number }>()
const airports = useAirportsStore()

const airport = computed(() => airports.find(props.guess.iata))
const isCorrect = computed(() => props.guess.distanceKm === 0)
const km = computed(() => props.guess.distanceKm.toLocaleString('cs-CZ'))
</script>

<template>
  <li>
    <div class="flex items-center gap-3 text-sm">
      <span class="flex-1 truncate">
        {{ index + 1 }} · {{ airport?.city ?? airport?.name ?? guess.iata }} ({{ guess.iata }})
      </span>
      <span class="text-neutral-600">{{ km }} km</span>
      <span class="w-4 text-center" :aria-label="isCorrect ? 'correct' : `direction ${Math.round(guess.bearingDeg)}°`">
        <FontAwesomeIcon v-if="isCorrect" :icon="faCheck" class="text-primary" />
        <!-- Arrow points north, rotated to the exact bearing -->
        <FontAwesomeIcon v-else :icon="faArrowUp" :style="{ transform: `rotate(${guess.bearingDeg}deg)` }" />
      </span>
      <span class="w-11 text-right font-bold">{{ guess.closeness }} %</span>
    </div>
    <div class="mt-1.5 h-1.5 rounded-full bg-neutral-200">
      <div class="h-full rounded-full bg-primary" :style="{ width: `${guess.closeness}%` }" />
    </div>
  </li>
</template>
