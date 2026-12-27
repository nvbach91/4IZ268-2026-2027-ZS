<script setup lang="ts">
import { MAX_GUESSES } from '@/config'

defineProps<{ used: number }>()
</script>

<template>
  <div class="flex gap-1" aria-hidden="true">
    <span
      v-for="i in MAX_GUESSES"
      :key="i"
      class="size-3.5 rounded-sm border border-neutral-900"
      :class="i <= used ? 'border-primary bg-primary' : ''"
    />
  </div>
</template>
