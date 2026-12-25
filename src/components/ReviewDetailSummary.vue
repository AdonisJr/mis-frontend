<script setup>
import { computed } from 'vue'
import ReviewScoreSummary from '@/components/ReviewScoreSummary.vue'
import { formatAcknowledgmentText, buildReviewSummarySections } from '@/utils/performanceReviewDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'

const NO_COMMENT_TEXT = 'No comment.'

const props = defineProps({
  review: { type: Object, required: true },
})

const summarySections = computed(() => buildReviewSummarySections(props.review))
const observations = computed(() => (props.review.has_observations ? (props.review.observations ?? []) : []))
const goals = computed(() => props.review.goals ?? [])
const acknowledgmentText = computed(() => formatAcknowledgmentText(props.review))
</script>

<template>
  <div class="space-y-4">
    <ReviewScoreSummary :overall-score="review.overall_score" :rating-label="review.rating_label" />
    <section v-for="section in summarySections" :key="section.key" class="space-y-2">
      <h3 class="text-sm font-bold text-ink">{{ section.title }}</h3>
      <ul class="divide-y divide-line rounded-md border border-line">
        <li v-for="criterion in section.criteria" :key="criterion.key" class="px-3 py-2 text-sm">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <p class="text-ink">{{ criterion.description }} <span class="text-xs text-ink-muted">({{ criterion.weightText }})</span></p>
            <p class="font-semibold tabular-nums text-ink">{{ criterion.scoreText }}</p>
          </div>
          <p v-if="criterion.comment" class="mt-1 text-xs text-ink-muted">{{ criterion.comment }}</p>
        </li>
      </ul>
    </section>
    <section v-if="observations.length > 0" class="space-y-2">
      <h3 class="text-sm font-bold text-ink">Classroom observations</h3>
      <ul class="divide-y divide-line rounded-md border border-line">
        <li v-for="observation in observations" :key="observation.id" class="px-3 py-2 text-sm">
          <p class="text-ink">
            {{ formatDisplayDate(observation.observed_on) }} · {{ observation.class_label }} · <span class="tabular-nums">{{ observation.score }} / 5</span>
          </p>
          <p v-if="observation.notes" class="mt-1 text-xs text-ink-muted">{{ observation.notes }}</p>
        </li>
      </ul>
    </section>
    <section v-if="goals.length > 0" class="space-y-2">
      <h3 class="text-sm font-bold text-ink">Goals</h3>
      <ol class="list-decimal space-y-1 pl-5 text-sm text-ink">
        <li v-for="goal in goals" :key="goal.id">{{ goal.body }}</li>
      </ol>
    </section>
    <p v-if="acknowledgmentText" class="text-sm text-ink">
      {{ acknowledgmentText }}
      <span class="text-ink-muted">{{ review.employee_comment || NO_COMMENT_TEXT }}</span>
    </p>
  </div>
</template>
