<script setup>
import { computed } from 'vue'
import DashboardBarChart from '@/components/DashboardBarChart.vue'
import DashboardStatCard from '@/components/DashboardStatCard.vue'
import { buildEnrollmentCards } from '@/utils/dashboardCards.js'
import { buildEnrollmentSeries, summarizeEnrollment } from '@/utils/dashboardCharts.js'

const props = defineProps({
  enrollment: { type: Object, required: true },
})

const cards = computed(() => buildEnrollmentCards(props.enrollment))
const gradeSeries = computed(() => buildEnrollmentSeries(props.enrollment.by_grade_level))
const gradeSummary = computed(() => summarizeEnrollment(gradeSeries.value))
</script>

<template>
  <div class="space-y-4">
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <DashboardStatCard v-for="card in cards" :key="card.key" :card="card" />
    </div>
    <DashboardBarChart
      title="Enrolled per grade level"
      orientation="horizontal"
      :series="gradeSeries"
      :summary="gradeSummary"
    />
  </div>
</template>
