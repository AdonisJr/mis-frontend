<script setup>
import { computed } from 'vue'
import DashboardBarChart from '@/components/DashboardBarChart.vue'
import DashboardStatCard from '@/components/DashboardStatCard.vue'
import { buildCollectionsCards, isCollectionsOwnScope } from '@/utils/dashboardCards.js'
import { buildDailyCollectionSeries, summarizeDailyCollections } from '@/utils/dashboardCharts.js'

const props = defineProps({
  collections: { type: Object, required: true },
})

const cards = computed(() => buildCollectionsCards(props.collections))
const isOwnScope = computed(() => isCollectionsOwnScope(props.collections))
const dailySeries = computed(() => buildDailyCollectionSeries(props.collections))
const dailySummary = computed(() => summarizeDailyCollections(dailySeries.value))
</script>

<template>
  <div class="space-y-4">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <DashboardStatCard v-for="card in cards" :key="card.key" :card="card" />
    </div>
    <DashboardBarChart v-if="!isOwnScope" title="Collections, last 30 days" :series="dailySeries" :summary="dailySummary" />
  </div>
</template>
