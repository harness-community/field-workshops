<script setup lang="ts">
// Opens a "show" block between labs. Frontmatter: block ("How the agent works"), minutes, emoji
defineProps<{ minutes?: number | string, emoji?: string, block?: string }>()
</script>

<template>
  <div class="slidev-layout h-section">
    <div class="h-section-meta">
      <span v-if="block" class="kicker">{{ block }}</span>
      <span v-if="minutes" class="h-chip">⏱ {{ minutes }} min</span>
    </div>
    <div v-if="emoji" class="big-emoji h-section-emoji">{{ emoji }}</div>
    <div class="h-section-body"><slot /></div>
  </div>
</template>

<style scoped>
.h-section {
  display: flex; flex-direction: column; justify-content: center;
  background:
    radial-gradient(900px 600px at 100% 0%, rgba(0, 173, 228, 0.22), transparent 60%),
    linear-gradient(160deg, var(--h-bg-deep), var(--h-bg) 75%);
}
.h-section-meta { display: flex; gap: 1rem; align-items: center; margin-bottom: 1.2rem; }
.h-chip { font-size: 0.9rem; padding: 0.2rem 0.7rem; border-radius: 999px; border: 1px solid var(--h-border); color: var(--h-muted); }
.h-section-emoji { font-size: 4.5rem; margin-bottom: 0.6rem; }
.h-section-body :deep(h1) { font-size: 3.4rem; max-width: 85%; }
.h-section-body :deep(p) { font-size: 1.55rem; color: var(--h-muted); max-width: 75%; }
</style>
