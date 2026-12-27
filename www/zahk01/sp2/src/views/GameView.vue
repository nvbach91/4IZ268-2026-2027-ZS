<script setup lang="ts">
import { computed, watch } from 'vue'
import DepartureBoard from '@/components/board/DepartureBoard.vue'
import GuessForm from '@/components/game/GuessForm.vue'
import GuessList from '@/components/game/GuessList.vue'
import HintList from '@/components/game/HintList.vue'
import ResultBanner from '@/components/game/ResultBanner.vue'
import SolutionMap from '@/components/game/SolutionMap.vue'
import SharePanel from '@/components/game/SharePanel.vue'
import AppPanel from '@/components/ui/AppPanel.vue'
import { useGameStore } from '@/stores/game'
import { today } from '@/utils/date'

/** Set by the /day/:date route; missing on / (today). */
const props = defineProps<{ date?: string }>()

const game = useGameStore()
const currentDate = computed(() => props.date ?? today())

// Re-start the game whenever the date in the URL changes (incl. browser back/forward).
watch(currentDate, (d) => game.start(d), { immediate: true })
</script>

<template>
  <ResultBanner v-if="game.isOver" class="mb-6" />

  <!-- items-start: each column keeps its own height instead of stretching to the taller one -->
  <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
    <!-- On mobile the board moves below the side panel once the game is over (wireframe 07). -->
    <DepartureBoard class="lg:w-[61%]" :class="game.isOver ? 'order-last lg:order-none' : ''" />

    <aside class="flex flex-col gap-4 lg:flex-1">
      <template v-if="!game.isOver">
        <GuessForm />
        <AppPanel title="Guesses">
          <GuessList />
        </AppPanel>
        <AppPanel title="Hints">
          <HintList />
        </AppPanel>
      </template>

      <template v-else>
        <AppPanel title="Map">
          <SolutionMap />
        </AppPanel>
        <AppPanel title="Your guesses">
          <GuessList />
        </AppPanel>
        <AppPanel title="Share">
          <SharePanel />
        </AppPanel>
      </template>
    </aside>
  </div>
</template>
