<!--
  A stylized Ask AI exchange: the prompt, the agent's proposal, then Accept.
  Each part appears on a click. Props: prompt, title (of the proposal), lines (proposal body), accepted (text after accept)
-->
<script setup lang="ts">
defineProps<{ prompt: string, title?: string, lines?: string[], accepted?: string }>()
</script>

<template>
  <div class="h-chat">
    <div class="h-chat-bar"><span class="h-dot" /><span class="h-dot" /><span class="h-dot" /><span class="h-chat-title">✨ Ask AI</span></div>
    <div class="h-chat-body">
      <div class="h-msg you"><span class="who">You</span>{{ prompt }}</div>
      <div v-click class="h-msg agent">
        <span class="who">Agent · proposal</span>
        <div class="h-proposal">
          <div class="h-proposal-title">{{ title ?? 'Proposed change' }}</div>
          <pre><template v-for="(l, i) in lines ?? []" :key="i">{{ l }}
</template></pre>
          <div class="h-actions"><span class="btn ghost">Reject</span><span class="btn accept">Accept</span></div>
        </div>
      </div>
      <div v-click class="h-msg done">✅ {{ accepted ?? 'Accepted. Created by you, recorded in the audit trail.' }}</div>
    </div>
  </div>
</template>

<style scoped>
.h-chat { border: 1px solid var(--h-border); border-radius: 16px; background: #0f131b; overflow: hidden; box-shadow: 0 30px 70px -25px rgba(0,0,0,0.9); font-size: 0.92rem; }
.h-chat-bar { display: flex; align-items: center; gap: 0.4rem; padding: 0.55rem 0.9rem; background: var(--h-surface-2); }
.h-dot { width: 0.65rem; height: 0.65rem; border-radius: 50%; background: #3b4558; }
.h-chat-title { margin-left: 0.6rem; font-weight: 600; font-size: 0.9rem; }
.h-chat-body { padding: 0.9rem; display: flex; flex-direction: column; gap: 0.65rem; }
.h-msg { border-radius: 12px; padding: 0.6rem 0.9rem; line-height: 1.4; }
.h-msg .who { display: block; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--h-muted); margin-bottom: 0.2rem; }
.h-msg.you { align-self: flex-end; max-width: 85%; background: rgba(0,173,228,0.16); border: 1px solid rgba(0,173,228,0.35); }
.h-msg.agent { background: var(--h-surface); border: 1px solid var(--h-border); }
.h-proposal-title { font-weight: 600; margin-bottom: 0.4rem; }
.h-proposal pre { font-family: var(--slidev-font-mono); font-size: 0.78rem; line-height: 1.45; color: var(--h-blue-pale); background: #0b0e14; border-radius: 8px; padding: 0.6rem 0.8rem; margin: 0; white-space: pre; border: none; }
.h-actions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.6rem; }
.btn { font-size: 0.85rem; font-weight: 600; padding: 0.25rem 0.9rem; border-radius: 8px; }
.btn.ghost { border: 1px solid var(--h-border); color: var(--h-muted); }
.btn.accept { background: var(--h-blue); color: #0b0d12; box-shadow: 0 0 20px rgba(0,173,228,0.55); }
.h-msg.done { background: rgba(61,220,132,0.12); border: 1px solid rgba(61,220,132,0.35); color: var(--h-green); font-weight: 600; }
</style>
