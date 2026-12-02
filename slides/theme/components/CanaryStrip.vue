<!--
  Pods during a release, advanced by clicks. Put `clicks: 4` in the slide's frontmatter and pass :step="$clicks".
  mode="bad" (default): canary appears → health check fails → canary deleted, stable untouched → rolled back.
  mode="good": canary appears → health check passes → rolling deploy moves every pod → done.
-->
<script setup lang="ts">
import { computed } from 'vue'
const props = withDefaults(defineProps<{ step?: number, mode?: 'good' | 'bad', from?: string, to?: string }>(), { step: 0, mode: 'bad', from: '1.2.0', to: '1.3.0' })

const pods = computed(() => {
  const s = props.step, bad = props.mode === 'bad'
  const stable = [1, 2, 3].map((n) => ({
    name: `showcase-…-${['2xkqp', 'h7m4n', 'wz9rt'][n - 1]}`,
    ver: !bad && s >= 3 ? props.to : props.from,
    state: !bad && s >= 3 ? 'new' : 'ok',
  }))
  const canary = { name: 'showcase-canary-…', ver: props.to, state: s >= 2 ? (bad ? 'sick' : 'new') : 'canary' }
  const showCanary = s >= 1 && !(s >= 3)
  return showCanary ? [...stable, canary] : stable
})

const caption = computed(() => {
  const s = props.step
  if (props.mode === 'bad')
    return ['3 pods serving ' + props.from + ' 🟢', '🐤 Canary: one pod on ' + props.to, '🩺 Health check: /health returns 503 ✕', '↩️ Rolled back: canary deleted, ' + props.from + ' never stopped', '🎉 No page, no outage, nobody woke up'][Math.min(s, 4)]
  return ['3 pods serving ' + props.from + ' 🟢', '🐤 Canary: one pod on ' + props.to, '🩺 Health check passes ✓', '🚀 Rolling deploy: every pod on ' + props.to, '🎉 Shipped'][Math.min(s, 4)]
})
</script>

<template>
  <div class="h-strip">
    <TransitionGroup name="pod" tag="ul">
      <li v-for="p in pods" :key="p.name" :class="p.state">
        <span class="chip" /><span class="name">{{ p.name }}</span><span class="ver">{{ p.ver }}<template v-if="p.state === 'sick'"> ✕</template></span>
      </li>
    </TransitionGroup>
    <div class="h-strip-caption">{{ caption }}</div>
  </div>
</template>

<style scoped>
.h-strip { border: 1px solid var(--h-border); border-radius: 16px; padding: 1.1rem 1.3rem; background: #0f131b; }
ul { list-style: none; padding: 0; margin: 0; min-height: 13rem; }
li { display: flex; align-items: center; gap: 0.75rem; padding: 0.55rem 0.4rem !important; border-bottom: 1px solid var(--h-border); font-family: var(--slidev-font-mono); font-size: 1rem; transition: all 0.5s; }
li::before { display: none; }
.chip { width: 0.8rem; height: 0.8rem; border-radius: 3px; background: var(--h-green); }
.ver { margin-left: auto; color: var(--h-muted); }
li.canary .chip { background: var(--h-yellow); }
li.canary .ver { color: var(--h-yellow); }
li.new .chip { background: var(--h-blue); }
li.new .ver { color: var(--h-blue); }
li.sick { background: rgba(255,90,95,0.1); }
li.sick .chip { background: var(--h-red); }
li.sick .ver, li.sick .name { color: var(--h-red); }
.h-strip-caption { margin-top: 0.9rem; font-weight: 600; font-size: 1.15rem; }
.pod-enter-from { opacity: 0; transform: translateX(-20px); }
.pod-leave-to { opacity: 0; transform: translateX(30px) scale(0.95); }
.pod-leave-active { position: absolute; }
</style>
