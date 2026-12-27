<script setup lang="ts">
import { computed } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons'
import BaseButton from '@/components/ui/BaseButton.vue'
import { START_DATE } from '@/config'
import { useStatsStore } from '@/stores/stats'
import type { ArchiveDayState, DateString } from '@/types'
import { isPlayable, monthGrid, today } from '@/utils/date'
import ArchiveDay from './ArchiveDay.vue'

const props = defineProps<{ month: string }>()
defineEmits<{ prev: []; next: [] }>()

const stats = useStatsStore()
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const weeks = computed(() => monthGrid(props.month))
const title = computed(() => {
  const [y, m] = props.month.split('-').map(Number)
  return new Date(y!, m! - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
})
const canGoBack = computed(() => props.month > START_DATE.slice(0, 7))
const canGoForward = computed(() => props.month < today().slice(0, 7))

function stateOf(date: DateString): ArchiveDayState {
  if (!isPlayable(date)) return 'unavailable'
  const result = stats.stats.results[date]
  if (result) return result.status
  return date === today() ? 'today' : 'not-played'
}
</script>

<template>
  <div class="mb-5 flex items-center gap-3">
    <h1 class="flex-1 text-3xl font-bold">Archive</h1>
    <BaseButton aria-label="Previous month" :disabled="!canGoBack" @click="$emit('prev')">
      <FontAwesomeIcon :icon="faChevronLeft" />
    </BaseButton>
    <span class="w-36 text-center font-medium">{{ title }}</span>
    <BaseButton aria-label="Next month" :disabled="!canGoForward" @click="$emit('next')">
      <FontAwesomeIcon :icon="faChevronRight" />
    </BaseButton>
  </div>

  <div class="grid grid-cols-7 gap-1.5 sm:gap-3">
    <span v-for="d in WEEKDAYS" :key="d" class="text-center text-[10px] tracking-widest text-neutral-500 uppercase">
      {{ d }}
    </span>
    <template v-for="(week, wi) in weeks" :key="wi">
      <template v-for="(date, di) in week" :key="date ?? `blank-${wi}-${di}`">
        <ArchiveDay
          v-if="date"
          :date="date"
          :state="stateOf(date)"
          :guesses="stats.stats.results[date]?.guesses"
        />
        <div v-else />
      </template>
    </template>
  </div>
</template>
