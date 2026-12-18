<script setup lang="ts">
import BaseModal from '@/components/ui/BaseModal.vue'
import { HINTS, MAX_GUESSES } from '@/config'

defineEmits<{ close: [] }>()
</script>

<template>
  <BaseModal title="How to play" @close="$emit('close')">
    <div class="flex flex-col gap-3 text-sm leading-relaxed">
      <p>Every day there's a new mystery airport. You see its real departure board – where do these flights leave from?</p>
      <p>
        You have <strong>{{ MAX_GUESSES }} guesses</strong>. After each guess you see the distance, the direction
        (arrow) and how close you are in %.
      </p>
      <p>Wrong guesses unlock hints:</p>
      <ul class="list-inside list-disc">
        <li v-for="h in HINTS" :key="h.id">{{ h.label }} – after guess {{ h.afterGuess }}</li>
      </ul>
      <p>A new airport is ready every day at midnight. Missed a day? Play it in the archive.</p>
    </div>
  </BaseModal>
</template>
