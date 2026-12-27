<script setup lang="ts">
import { onMounted } from 'vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import HowToPlayModal from '@/components/modals/HowToPlayModal.vue'
import StatsModal from '@/components/modals/StatsModal.vue'
import { useAirportsStore } from '@/stores/airports'
import { useUiStore } from '@/stores/ui'

const airports = useAirportsStore()
const ui = useUiStore()

onMounted(() => airports.load())
</script>

<template>
  <div class="mx-auto max-w-[1440px] px-4 pb-8 md:px-12">
    <AppHeader />
    <main>
      <RouterView />
    </main>
  </div>

  <HowToPlayModal v-if="ui.openModal === 'help'" @close="ui.close" />
  <StatsModal v-if="ui.openModal === 'stats'" @close="ui.close" />
</template>
