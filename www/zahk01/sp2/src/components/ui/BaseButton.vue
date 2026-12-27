<script setup lang="ts">
withDefaults(defineProps<{ variant?: 'primary' | 'secondary' | 'icon'; type?: 'button' | 'submit' }>(), {
  variant: 'secondary',
  type: 'button',
})
</script>

<template>
  <button
    :type="type"
    class="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border text-sm font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-40"
    :class="{
      'border-primary bg-primary px-4 text-white hover:border-primary-hover hover:bg-primary-hover': variant === 'primary',
      'border-neutral-900': variant !== 'primary',
      'bg-white px-3 text-neutral-900 hover:bg-neutral-100': variant === 'secondary',
      'size-9 bg-white text-neutral-900 hover:bg-neutral-100': variant === 'icon',
    }"
  >
    <slot />
  </button>
</template>
