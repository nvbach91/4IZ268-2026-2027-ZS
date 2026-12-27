<script setup>
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <header>
    <div class="wrapper">
      <nav>
        <RouterLink to="/">Domů</RouterLink>
        <RouterLink to="/search">Hledat</RouterLink>
        <RouterLink to="/to-see">Ke shlédnutí</RouterLink>
      </nav>
    </div>
  </header>

  <RouterView />
</template>

<style scoped></style>
