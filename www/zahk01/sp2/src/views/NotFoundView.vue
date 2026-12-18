<script setup lang="ts">
import BaseButton from '@/components/ui/BaseButton.vue'
</script>

<template>
  <section class="py-24 text-center">
    <h1 class="text-3xl font-bold">Page not found</h1>
    <p class="mt-2 text-neutral-500">This day doesn't exist or can't be played yet.</p>
    <BaseButton class="mt-6" @click="$router.push({ name: 'today' })">Play today's airport</BaseButton>
  </section>
</template>
