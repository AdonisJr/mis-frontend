<script setup>
import DashboardChartSkeleton from '@/components/DashboardChartSkeleton.vue'
import DashboardStatCardSkeleton from '@/components/DashboardStatCardSkeleton.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import SkeletonTable from '@/components/SkeletonTable.vue'
import { DASHBOARD_SCAN_COLUMNS } from '@/utils/dashboardCards.js'
import {
  ACCOUNTING_GROUP_KEY,
  ATTENDANCE_GROUP_KEY,
  COLLECTIONS_GROUP_KEY,
  ENROLLMENT_GROUP_KEY,
} from '@/utils/dashboardGroups.js'

const THREE_CARD_GRID_CLASS = 'grid grid-cols-1 gap-3 sm:grid-cols-3'
const TWO_COLUMN_GRID_CLASS = 'grid grid-cols-1 gap-3 sm:grid-cols-2'
const HORIZONTAL_ORIENTATION = 'horizontal'
// Which cards of each group carry a detail line (mirrors buildXCards in dashboardCards.js)
const ATTENDANCE_DETAIL_FLAGS = Object.freeze([true, false, false])
const ENROLLMENT_DETAIL_FLAGS = Object.freeze([true, false, false])
const COLLECTIONS_DETAIL_FLAGS = Object.freeze([true, true, false, false])
const ACCOUNTING_DETAIL_FLAGS = Object.freeze([true, true, true, true, false, true, false])

defineProps({
  groupKey: { type: String, required: true },
})
</script>

<template>
  <SkeletonRegion class="space-y-4">
    <template v-if="groupKey === ATTENDANCE_GROUP_KEY">
      <div :class="THREE_CARD_GRID_CLASS">
        <DashboardStatCardSkeleton v-for="(hasDetail, index) in ATTENDANCE_DETAIL_FLAGS" :key="index" :has-detail="hasDetail" />
      </div>
      <DashboardChartSkeleton />
      <SkeletonTable :columns="DASHBOARD_SCAN_COLUMNS" />
    </template>
    <template v-else-if="groupKey === ENROLLMENT_GROUP_KEY">
      <div :class="THREE_CARD_GRID_CLASS">
        <DashboardStatCardSkeleton v-for="(hasDetail, index) in ENROLLMENT_DETAIL_FLAGS" :key="index" :has-detail="hasDetail" />
      </div>
      <DashboardChartSkeleton :orientation="HORIZONTAL_ORIENTATION" />
    </template>
    <template v-else-if="groupKey === COLLECTIONS_GROUP_KEY">
      <div :class="TWO_COLUMN_GRID_CLASS">
        <DashboardStatCardSkeleton v-for="(hasDetail, index) in COLLECTIONS_DETAIL_FLAGS" :key="index" :has-detail="hasDetail" />
      </div>
      <DashboardChartSkeleton />
    </template>
    <div v-else-if="groupKey === ACCOUNTING_GROUP_KEY" :class="TWO_COLUMN_GRID_CLASS">
      <DashboardStatCardSkeleton v-for="(hasDetail, index) in ACCOUNTING_DETAIL_FLAGS" :key="index" :has-detail="hasDetail" />
    </div>
  </SkeletonRegion>
</template>
