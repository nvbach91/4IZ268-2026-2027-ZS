<script setup lang="ts">
import { computed, ref } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useGameStore } from '@/stores/game'
import { buildShareText, copyToClipboard } from '@/utils/share'
import NextAirportCountdown from './NextAirportCountdown.vue'

const game = useGameStore()
const copied = ref<boolean | null>(null)

const text = computed(() => (game.date ? buildShareText(game.date, game.guesses, game.status) : ''))
// Preview without the URL line
const preview = computed(() => text.value.split('\n').slice(0, 2).join('\n'))

async function copy() {
  copied.value = await copyToClipboard(text.value)
  setTimeout(() => (copied.value = null), 2000)
}
</script>

<template>
  <pre class="rounded-md bg-neutral-100 p-3 font-mono text-sm whitespace-pre-wrap">{{ preview }}</pre>

  <div class="mt-3 flex items-center gap-3">
    <BaseButton variant="primary" @click="copy">
      {{ copied === true ? 'Copied!' : copied === false ? 'Copy failed' : 'Copy result' }}
    </BaseButton>
    <NextAirportCountdown class="ml-auto" />
  </div>
</template>
