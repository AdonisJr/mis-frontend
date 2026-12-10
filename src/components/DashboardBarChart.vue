<script setup>
import { computed } from 'vue'
import { buildChartBars, buildColumnRects } from '@/utils/dashboardCharts.js'

const VERTICAL_ORIENTATION = 'vertical'
const HORIZONTAL_ORIENTATION = 'horizontal'

const props = defineProps({
  title: { type: String, default: '' },
  series: { type: Array, required: true },
  summary: { type: String, default: '' },
  orientation: { type: String, default: VERTICAL_ORIENTATION },
})

const chartBars = computed(() => buildChartBars(props.series))
const columnRects = computed(() => buildColumnRects(chartBars.value))
const isVertical = computed(() => props.orientation !== HORIZONTAL_ORIENTATION)
</script>

<template>
  <div class="space-y-2">
    <h3 v-if="title" class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ title }}</h3>
    <div v-if="isVertical">
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" class="h-32 w-full">
        <rect
          v-for="columnRect in columnRects"
          :key="columnRect.key"
          :x="columnRect.x"
          :y="columnRect.y"
          :width="columnRect.width"
          :height="columnRect.height"
          class="fill-accent"
        />
      </svg>
      <div class="flex" aria-hidden="true">
        <span v-for="chartBar in chartBars" :key="chartBar.key" class="min-w-0 flex-1 truncate text-center text-xs text-ink-muted">
          {{ chartBar.isLabelShown ? chartBar.label : '' }}
        </span>
      </div>
    </div>
    <ul v-else class="space-y-1.5" aria-hidden="true">
      <li v-for="chartBar in chartBars" :key="chartBar.key" class="flex items-center gap-2 text-xs">
        <span class="w-32 shrink-0 truncate text-ink">{{ chartBar.label }}</span>
        <svg viewBox="0 0 100 4" preserveAspectRatio="none" class="h-2 flex-1">
          <rect x="0" y="0" width="100" height="4" class="fill-parchment" />
          <rect x="0" y="0" :width="chartBar.percent" height="4" class="fill-accent" />
        </svg>
        <span class="w-12 shrink-0 text-right tabular-nums text-ink">{{ chartBar.valueText }}</span>
      </li>
    </ul>
    <p class="text-xs text-ink-muted">{{ summary }}</p>
  </div>
</template>
