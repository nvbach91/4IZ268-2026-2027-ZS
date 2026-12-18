<script setup lang="ts">
import { computed } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faXmark } from '@fortawesome/free-solid-svg-icons'

/** counts[0..5] = wins in 1..6 guesses, losses = games lost */
const props = defineProps<{ counts: number[]; losses: number }>()

const rows = computed(() => [
  ...props.counts.map((count, i) => ({ label: String(i + 1), count })),
  { label: 'lost', count: props.losses },
])
const max = computed(() => Math.max(1, ...rows.value.map((r) => r.count)))
</script>

<template>
  <ul class="flex flex-col gap-1.5">
    <li v-for="row in rows" :key="row.label" class="flex items-center gap-2.5 text-sm">
      <span class="w-3.5 text-center">
        <FontAwesomeIcon v-if="row.label === 'lost'" :icon="faXmark" aria-label="Lost" />
        <template v-else>{{ row.label }}</template>
      </span>
      <span
        class="flex h-5 min-w-7 justify-end rounded-sm bg-primary px-2 text-xs leading-5 font-bold text-white"
        :style="{ width: `${(row.count / max) * 100}%` }"
      >
        {{ row.count }}
      </span>
    </li>
  </ul>
</template>
