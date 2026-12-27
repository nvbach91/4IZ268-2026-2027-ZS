<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import ArchiveCalendar from '@/components/archive/ArchiveCalendar.vue'
import { shiftMonth, today } from '@/utils/date'

/** "YYYY-MM" from /archive/:month, defaults to the current month. */
const props = defineProps<{ month?: string }>()
const router = useRouter()

const currentMonth = computed(() => props.month || today().slice(0, 7))

function goToMonth(delta: number) {
  // Month lives in the URL, so browser back/forward walks through months.
  router.push({ name: 'archive', params: { month: shiftMonth(currentMonth.value, delta) } })
}
</script>

<template>
  <section class="mx-auto max-w-[912px]">
    <ArchiveCalendar :month="currentMonth" @prev="goToMonth(-1)" @next="goToMonth(1)" />
  </section>
</template>
