<!-- An Instruqt tab or button name, styled like the real thing: <Tab>Editor</Tab>, <Tab kind="check">Check</Tab> -->
<script setup lang="ts">
defineProps<{ kind?: 'tab' | 'check' | 'skip' | 'ai' }>()
</script>

<template>
  <span class="h-tab" :class="kind ?? 'tab'"><slot /></span>
</template>

<style scoped>
.h-tab { display: inline-block; font-size: 0.85em; font-weight: 600; padding: 0.08em 0.6em; border-radius: 8px; border: 1px solid var(--h-border); background: var(--h-surface-2); color: var(--h-text); white-space: nowrap; }
.h-tab.check { background: #1f8f55; border-color: #1f8f55; color: #fff; }
.h-tab.skip { background: transparent; border-style: dashed; color: var(--h-muted); }
.h-tab.ai { background: linear-gradient(90deg, #0a5fb4, #9e5aff); border: none; color: #fff; }
</style>
