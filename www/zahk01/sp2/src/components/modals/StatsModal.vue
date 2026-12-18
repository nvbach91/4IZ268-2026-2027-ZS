<script setup lang="ts">
import { computed } from 'vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import { useStatsStore } from '@/stores/stats'
import GuessDistribution from './GuessDistribution.vue'

defineEmits<{ close: [] }>()
const store = useStatsStore()

const numbers = computed(() => [
  { label: 'Played', value: store.stats.played },
  { label: 'Win %', value: store.winPercent },
  { label: 'Current streak', value: store.stats.currentStreak },
  { label: 'Max streak', value: store.stats.maxStreak },
])
</script>

<template>
  <BaseModal title="Statistics" @close="$emit('close')">
    <dl class="mb-6 grid grid-cols-4 text-center">
      <div v-for="n in numbers" :key="n.label" class="flex flex-col-reverse">
        <dt class="text-xs text-neutral-500">{{ n.label }}</dt>
        <dd class="text-3xl font-bold">{{ n.value }}</dd>
      </div>
    </dl>

    <h3 class="mb-4 text-xs font-medium tracking-widest text-neutral-500 uppercase">Guess distribution</h3>
    <GuessDistribution :counts="store.stats.distribution" :losses="store.stats.played - store.stats.wins" />
  </BaseModal>
</template>
