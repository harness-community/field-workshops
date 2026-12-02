<script setup lang="ts">
// Footer on content slides: the Harness mark, the deck's short title, and the slide number.
import { computed } from 'vue'
import { useSlideContext } from '@slidev/client'
import mark from './assets/harness-mark.svg'
const { $frontmatter, $page, $slidev } = useSlideContext()
// $frontmatter is a plain reactive object here, not a ref
const hidden = computed(() => ['cover', 'end', 'lab', 'section'].includes(($frontmatter as any).layout) || ($frontmatter as any).footer === false)
const label = computed(() => ($slidev.configs as any).footer ?? $slidev.configs.title)
</script>

<template>
  <div v-if="!hidden" class="h-footer">
    <img :src="mark" alt=""><span>{{ label }}</span><span class="h-footer-no">{{ $page }}</span>
  </div>
</template>

<style scoped>
.h-footer { position: absolute; left: 3.75rem; right: 3.75rem; bottom: 1.1rem; display: flex; align-items: center; gap: 0.6rem; font-size: 0.8rem; color: var(--h-muted); }
.h-footer img { height: 1rem; }
.h-footer-no { margin-left: auto; font-family: var(--slidev-font-mono); }
</style>
