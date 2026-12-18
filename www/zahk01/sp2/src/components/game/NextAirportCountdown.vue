<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { formatCountdown, msUntilMidnight } from '@/utils/date'

const remaining = ref(msUntilMidnight())
let timer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  timer = setInterval(() => (remaining.value = msUntilMidnight()), 1000)
})
onUnmounted(() => clearInterval(timer))
</script>

<template>
  <span class="text-sm text-neutral-500">
    Next airport in
    <span class="ml-1 font-mono text-lg font-bold text-neutral-900">{{ formatCountdown(remaining) }}</span>
  </span>
</template>
