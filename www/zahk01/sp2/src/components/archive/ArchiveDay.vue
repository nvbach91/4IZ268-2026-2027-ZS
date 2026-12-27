<script setup lang="ts">
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faCheck, faXmark } from '@fortawesome/free-solid-svg-icons'
import { MAX_GUESSES } from '@/config'
import type { ArchiveDayState, DateString } from '@/types'

defineProps<{ date: DateString; state: ArchiveDayState; guesses?: number }>()
</script>

<template>
  <component
    :is="state === 'unavailable' ? 'div' : 'RouterLink'"
    :to="state === 'unavailable' ? undefined : { name: 'day', params: { date } }"
    class="flex h-16 flex-col justify-between rounded-md border p-2 text-sm sm:h-[76px]"
    :class="{
      'border-neutral-300 bg-neutral-200': state === 'won',
      'border-neutral-300 bg-white': state === 'lost',
      'border-dashed border-neutral-400 hover:bg-neutral-50': state === 'not-played',
      'border-2 border-primary text-primary': state === 'today',
      'border-dashed border-neutral-200 text-neutral-300': state === 'unavailable',
    }"
    :aria-label="`${date}: ${state}`"
  >
    <span class="font-bold">{{ Number(date.slice(8)) }}</span>
    <span v-if="state === 'won'" class="self-end text-xs">
      <FontAwesomeIcon :icon="faCheck" /> {{ guesses }}/{{ MAX_GUESSES }}
    </span>
    <span v-else-if="state === 'lost'" class="self-end text-xs">
      <FontAwesomeIcon :icon="faXmark" /> X/{{ MAX_GUESSES }}
    </span>
    <span v-else-if="state === 'today'" class="self-end text-xs">Today</span>
  </component>
</template>
