<script setup>
import { computed } from 'vue'

const CARD_CLASS =
  'block rounded-lg border border-line bg-surface p-3 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const LINK_HOVER_CLASS = 'hover:bg-accent-soft'

const props = defineProps({
  card: { type: Object, required: true },
})

const cardClass = computed(() => (props.card.to ? `${CARD_CLASS} ${LINK_HOVER_CLASS}` : CARD_CLASS))
</script>

<template>
  <RouterLink v-if="card.to" :to="card.to" :class="cardClass">
    <p class="text-xs text-ink-muted">{{ card.label }}</p>
    <p class="text-2xl font-semibold tabular-nums text-ink">{{ card.valueText }}</p>
    <p v-if="card.detailText" class="text-xs text-ink-muted">{{ card.detailText }}</p>
  </RouterLink>
  <div v-else :class="cardClass">
    <p class="text-xs text-ink-muted">{{ card.label }}</p>
    <p class="text-2xl font-semibold tabular-nums text-ink">{{ card.valueText }}</p>
    <p v-if="card.detailText" class="text-xs text-ink-muted">{{ card.detailText }}</p>
  </div>
</template>
