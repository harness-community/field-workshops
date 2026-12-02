<script setup lang="ts">
// The "your turn" slide that sends students into a lab.
// Frontmatter: lab (number or label), minutes, emoji. Default slot: what they'll do.
// Named slot `watch` (::watch:: in markdown): what to look out for.
defineProps<{ lab?: number | string, minutes?: number | string, emoji?: string }>()
</script>

<template>
  <div class="slidev-layout h-lab">
    <div class="h-lab-head">
      <span class="h-lab-tag">🧪 Your turn{{ lab !== undefined ? ` · Lab ${lab}` : '' }}</span>
      <span v-if="minutes" class="h-lab-time">⏱ {{ minutes }} min</span>
    </div>
    <div class="h-lab-grid">
      <div class="h-lab-main">
        <div v-if="emoji" class="big-emoji">{{ emoji }}</div>
        <slot />
      </div>
      <div v-if="$slots.watch" class="card h-lab-watch">
        <h3>👀 Watch for</h3>
        <slot name="watch" />
      </div>
    </div>
    <div class="h-lab-foot">
      <span>✅ Click <b>Check</b> when you're done</span>
      <span>⏭️ Stuck? <b>Skip</b> puts you exactly where the next lab starts</span>
      <span>🙋 Hand up any time</span>
    </div>
  </div>
</template>

<style scoped>
.h-lab {
  display: flex; flex-direction: column;
  background:
    radial-gradient(700px 500px at 100% 100%, rgba(61, 220, 132, 0.14), transparent 60%),
    radial-gradient(800px 500px at 0% 0%, rgba(0, 173, 228, 0.16), transparent 60%),
    var(--h-bg);
}
.h-lab-head { display: flex; align-items: center; gap: 1rem; margin-bottom: 1.4rem; }
.h-lab-tag { font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #0b0d12; background: var(--h-green); padding: 0.3rem 0.9rem; border-radius: 999px; font-size: 1rem; }
.h-lab-time { font-weight: 600; color: var(--h-green); }
.h-lab-grid { display: grid; grid-template-columns: 1.35fr 1fr; gap: 2.2rem; flex: 1; align-items: start; }
.h-lab-main :deep(h1) { font-size: 2.9rem; margin: 0.4rem 0 1rem; }
.h-lab-watch { font-size: 1.15rem; }
.h-lab-watch :deep(h3) { color: var(--h-yellow); }
.h-lab-foot { display: flex; gap: 2rem; font-size: 1rem; color: var(--h-muted); border-top: 1px solid var(--h-border); padding-top: 0.9rem; }
.h-lab-foot b { color: var(--h-text); }
</style>
