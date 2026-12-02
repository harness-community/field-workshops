<script setup lang="ts">
// Title slide. Frontmatter: image (a deck-relative URL, or 'none'), event (overrides headmatter `event`)
import { computed } from 'vue'
import { useSlideContext } from '@slidev/client'
import logo from '../assets/harness-logo.svg'
import canary from '../assets/captain-canary.png'
const props = defineProps<{ image?: string, event?: string }>()
const { $slidev } = useSlideContext()
const art = computed(() => props.image === 'none' ? null : (props.image ?? canary))
const eventLine = computed(() => props.event ?? ($slidev.configs as any).event)
</script>

<template>
  <div class="slidev-layout h-cover">
    <img class="h-cover-logo" :src="logo" alt="Harness">
    <div class="h-cover-body"><slot /></div>
    <div v-if="eventLine" class="h-cover-event">{{ eventLine }}</div>
    <img v-if="art" class="h-cover-art" :src="art" alt="">
  </div>
</template>

<style scoped>
.h-cover {
  display: flex; flex-direction: column; justify-content: center; position: relative; overflow: hidden;
  background:
    radial-gradient(800px 520px at 82% 55%, rgba(0, 173, 228, 0.28), transparent 65%),
    radial-gradient(700px 500px at 5% 110%, rgba(158, 90, 255, 0.22), transparent 60%),
    linear-gradient(160deg, var(--h-bg-deep), var(--h-bg) 70%);
}
.h-cover-logo { position: absolute; top: 2.6rem; left: 3.75rem; height: 2.1rem; }
.h-cover-body { max-width: 56%; position: relative; z-index: 1; }
.h-cover-body :deep(h1) { font-size: 3.6rem; line-height: 1.04; margin-bottom: 1rem; }
.h-cover-body :deep(h1 + p), .h-cover-body :deep(p) { font-size: 1.5rem; color: var(--h-muted); }
.h-cover-event { position: absolute; bottom: 2.6rem; left: 3.75rem; color: var(--h-blue); font-weight: 600; letter-spacing: 0.06em; }
.h-cover-art { position: absolute; right: 3rem; bottom: 2.5rem; height: 70%; max-width: 40%; object-fit: contain; filter: drop-shadow(0 25px 45px rgba(0,0,0,0.55)); }
</style>
