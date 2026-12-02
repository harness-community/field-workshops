<!--
  The Instruqt invite link as a QR code plus a short URL.
  Where the link comes from, first match wins:
    1. ?invite=<url> on the deck's URL (open the deck once with it; the tab remembers it)
    2. the `url` prop
    3. `inviteUrl` in the deck's headmatter (or the customer overlay's deck.json)
  With none, it shows "your instructor will share the link".
-->
<script setup lang="ts">
import { computed } from 'vue'
import { renderSVG } from 'uqr'
import { useSlideContext } from '@slidev/client'

const props = defineProps<{ url?: string }>()
const { $slidev } = useSlideContext()
const KEY = 'harness-workshop-invite'

function fromQuery(): string | undefined {
  if (typeof window === 'undefined') return
  const search = window.location.search || window.location.hash.split('?')[1] || ''
  const q = new URLSearchParams(search.startsWith('?') ? search : `?${search}`).get('invite')
  if (q) sessionStorage.setItem(KEY, q)
  return q ?? sessionStorage.getItem(KEY) ?? undefined
}

const link = computed(() => fromQuery() ?? props.url ?? ($slidev.configs as any).inviteUrl)
const svg = computed(() => link.value ? renderSVG(link.value, { border: 1, whiteColor: '#ffffff', blackColor: '#0b0d12' }) : '')
const short = computed(() => link.value?.replace(/^https?:\/\//, ''))
</script>

<template>
  <div class="h-invite">
    <template v-if="link">
      <div class="h-invite-qr" v-html="svg" />
      <a class="h-invite-url" :href="link" target="_blank">{{ short }}</a>
    </template>
    <div v-else class="h-invite-none">🔗 Your instructor will share the invite link</div>
  </div>
</template>

<style scoped>
.h-invite { display: flex; flex-direction: column; align-items: center; gap: 0.8rem; }
.h-invite-qr { width: 15rem; height: 15rem; border-radius: 16px; overflow: hidden; background: #fff; padding: 0.4rem; box-shadow: 0 0 0 1px rgba(0,173,228,0.5), 0 20px 60px -15px rgba(0,173,228,0.6); }
.h-invite-qr :deep(svg) { width: 100%; height: 100%; }
.h-invite-url { font-family: var(--slidev-font-mono); font-size: 0.85rem; border: none !important; color: var(--h-muted) !important; max-width: 20rem; overflow-wrap: anywhere; text-align: center; }
.h-invite-none { width: 15rem; height: 15rem; display: grid; place-items: center; text-align: center; padding: 1.2rem; border: 2px dashed var(--h-border); border-radius: 16px; color: var(--h-muted); font-size: 1.1rem; }
</style>
