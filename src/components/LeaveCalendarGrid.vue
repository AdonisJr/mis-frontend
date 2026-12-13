<script setup>
import { CALENDAR_WEEKDAY_LABELS } from '@/utils/leaveCalendarDisplay.js'

const IN_MONTH_CELL_CLASS = 'bg-surface text-ink'
const OUT_OF_MONTH_CELL_CLASS = 'bg-page text-ink-muted'

defineProps({
  weeks: { type: Array, required: true },
})

function getCellClass(dayCell) {
  return dayCell.isInMonth ? IN_MONTH_CELL_CLASS : OUT_OF_MONTH_CELL_CLASS
}
</script>

<template>
  <div class="overflow-x-auto">
    <div class="min-w-176">
      <div class="grid grid-cols-7 border-b border-line bg-parchment">
        <span
          v-for="weekdayLabel in CALENDAR_WEEKDAY_LABELS"
          :key="weekdayLabel"
          class="px-2 py-2 text-xs font-semibold uppercase tracking-wider text-ink-muted"
        >
          {{ weekdayLabel }}
        </span>
      </div>
      <div v-for="(week, weekIndex) in weeks" :key="weekIndex" class="grid grid-cols-7 border-b border-line last:border-b-0">
        <div
          v-for="dayCell in week"
          :key="dayCell.date"
          :class="getCellClass(dayCell)"
          class="min-h-24 border-r border-line p-1.5 last:border-r-0"
        >
          <span class="block text-xs font-semibold tabular-nums">{{ dayCell.dayNumber }}</span>
          <ul class="mt-1 space-y-1">
            <li
              v-for="calendarEntry in dayCell.entries"
              :key="calendarEntry.key"
              class="wrap-break-word rounded-md bg-accent-soft px-1.5 py-0.5 text-xs text-ink"
            >
              {{ calendarEntry.text }}
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>
