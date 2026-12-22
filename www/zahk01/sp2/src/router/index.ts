import { createRouter, createWebHistory } from 'vue-router'
import GameView from '@/views/GameView.vue'
import { isPlayable } from '@/utils/date'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'today', component: GameView },
    {
      path: '/day/:date',
      name: 'day',
      component: GameView,
      props: true,
      // Only dates between START_DATE and today can be played.
      beforeEnter: (to) => (isPlayable(String(to.params.date)) ? true : { name: 'not-found' }),
    },
    {
      // Optional month, e.g. /archive/2026-11
      path: '/archive/:month(\\d{4}-\\d{2})?',
      name: 'archive',
      component: () => import('@/views/ArchiveView.vue'),
      props: true,
    },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

export default router
