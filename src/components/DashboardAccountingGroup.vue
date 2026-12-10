<script setup>
import { computed } from 'vue'
import DashboardStatCard from '@/components/DashboardStatCard.vue'
import { buildAccountingCards } from '@/utils/dashboardCards.js'

const props = defineProps({
  accounting: { type: Object, required: true },
})

const cards = computed(() => buildAccountingCards(props.accounting))
</script>

<template>
  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
    <DashboardStatCard v-for="card in cards" :key="card.key" :card="card" />
  </div>
</template>
