<script setup lang="ts">
import logo from '../assets/harness-logo.svg'
import canary from '../assets/captain-canary.png'
</script>

<template>
  <div class="slidev-layout h-end">
    <div class="h-end-body"><slot /></div>
    <img class="h-end-art" :src="canary" alt="">
    <img class="h-end-logo" :src="logo" alt="Harness">
  </div>
</template>

<style scoped>
.h-end {
  display: flex; flex-direction: column; justify-content: center; position: relative; overflow: hidden;
  background: radial-gradient(800px 600px at 80% 50%, rgba(0, 173, 228, 0.25), transparent 65%), linear-gradient(160deg, var(--h-bg-deep), var(--h-bg));
}
.h-end-body { max-width: 58%; }
.h-end-body :deep(h1) { font-size: 3.6rem; }
.h-end-art { position: absolute; right: 4rem; top: 50%; transform: translateY(-50%) rotate(-6deg); height: 70%; }
.h-end-logo { position: absolute; left: 3.75rem; bottom: 2.4rem; height: 1.8rem; }
</style>
