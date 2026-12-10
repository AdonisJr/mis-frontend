<script setup>
import { computed } from 'vue'
import { BookCheck, Search, SearchX } from '@lucide/vue'
import {
  buildSelectAllLabel,
  filterSubjectsBySearch,
  getSelectionState,
  groupSubjectsByType,
  listSubjectIds,
  SELECTION_ALL,
  SELECTION_SOME,
  toggleSubjectIds,
} from '@/utils/curriculumPicker.js'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import { SKELETON_LOADING_LABEL } from '@/utils/skeletonLayout.js'
import { formatWeeklyHours } from '@/utils/subjectDisplay.js'

const SEARCH_FIELD_ID = 'curriculum-add-search'
const LIST_ERROR_ID = 'curriculum-add-subjects-error'
const SEARCH_LABEL = 'Search subjects'
const SEARCH_PLACEHOLDER = 'Search by code or name'
const LIST_LABEL = 'Subjects you can add'
const CLEAR_SELECTION_LABEL = 'Clear selection'
const CLEAR_SEARCH_LABEL = 'Clear search'
const ALL_ADDED_TITLE = 'Everything is already here'
const ALL_ADDED_HINT = 'Every active subject for this group is in the curriculum. New subjects are created on the Subjects page.'
const SKELETON_ROWS = 4

const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const CHECKBOX_CLASS =
  'size-4 shrink-0 cursor-pointer rounded accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed'
const LINK_BUTTON_CLASS =
  'rounded-md px-1.5 py-0.5 text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const ROW_CLASS =
  'flex cursor-pointer items-center gap-3 border-l-2 px-3 py-2.5 hover:bg-accent-soft has-[:disabled]:cursor-not-allowed'

const props = defineProps({
  subjectOptions: { type: Array, required: true },
  selectedIds: { type: Array, required: true },
  searchText: { type: String, required: true },
  groupLabel: { type: String, required: true },
  usedCount: { type: Number, default: 0 },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  isLoading: { type: Boolean, default: false },
})

const emit = defineEmits(['update:selectedIds', 'update:searchText'])

const visibleSubjects = computed(() => filterSubjectsBySearch(props.subjectOptions, props.searchText))
const visibleIds = computed(() => listSubjectIds(visibleSubjects.value))
const subjectGroups = computed(() => groupSubjectsByType(visibleSubjects.value))
const isFiltered = computed(() => props.searchText.trim() !== '')
const listError = computed(() => props.fieldErrors.subject_ids?.[0] ?? '')
const isAllAdded = computed(() => !props.isLoading && props.subjectOptions.length === 0)
const isNoMatch = computed(() => !props.isLoading && !isAllAdded.value && visibleSubjects.value.length === 0)

function isSelected(subjectId) {
  return props.selectedIds.includes(subjectId)
}

function getState(subjects) {
  return getSelectionState(props.selectedIds, listSubjectIds(subjects))
}

function toggle(subjectIds) {
  emit('update:selectedIds', toggleSubjectIds(props.selectedIds, subjectIds))
}

function countSelected(subjects) {
  return subjects.filter((subject) => isSelected(subject.id)).length
}
</script>

<template>
  <fieldset :disabled="isDisabled" class="m-0 min-w-0 space-y-3 border-0 p-0">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="text-sm text-ink">Adding to <span class="font-semibold">{{ groupLabel }}</span></p>
      <span v-if="usedCount > 0" class="rounded-full bg-neutral-soft px-2.5 py-0.5 text-xs font-bold text-neutral">
        {{ usedCount }} already in curriculum
      </span>
    </div>

    <div class="relative">
      <label :for="SEARCH_FIELD_ID" class="sr-only">{{ SEARCH_LABEL }}</label>
      <Search :size="16" aria-hidden="true" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted" />
      <input
        :id="SEARCH_FIELD_ID"
        type="search"
        autocomplete="off"
        :value="searchText"
        :placeholder="SEARCH_PLACEHOLDER"
        :class="INPUT_CLASS"
        :disabled="isLoading || isAllAdded"
        @input="emit('update:searchText', $event.target.value)"
        @keydown.enter.prevent
      />
    </div>

    <div
      v-if="visibleSubjects.length > 0"
      class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-parchment px-3 py-2"
    >
      <label class="flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
        <input
          type="checkbox"
          :class="CHECKBOX_CLASS"
          :checked="getState(visibleSubjects) === SELECTION_ALL"
          :indeterminate="getState(visibleSubjects) === SELECTION_SOME"
          @change="toggle(visibleIds)"
        />
        {{ buildSelectAllLabel(visibleSubjects.length, isFiltered) }}
      </label>
      <button v-if="selectedIds.length > 0" type="button" :class="LINK_BUTTON_CLASS" @click="emit('update:selectedIds', [])">
        {{ CLEAR_SELECTION_LABEL }}
      </button>
    </div>

    <div
      role="group"
      :aria-label="LIST_LABEL"
      :aria-busy="isLoading"
      :aria-describedby="listError ? LIST_ERROR_ID : undefined"
      class="max-h-[min(50vh,26rem)] overflow-y-auto rounded-md border border-line"
      :class="{ 'border-danger': listError }"
    >
      <div v-if="isLoading" class="space-y-px">
        <span class="sr-only">{{ SKELETON_LOADING_LABEL }}</span>
        <div v-for="row in SKELETON_ROWS" :key="row" class="flex items-center gap-3 px-3 py-3" aria-hidden="true">
          <SkeletonBlock width-class="w-4" height-class="h-4" />
          <SkeletonBlock width-class="w-14" height-class="h-3" />
          <SkeletonBlock width-class="flex-1" height-class="h-3" />
        </div>
      </div>

      <div v-else-if="isAllAdded" class="flex flex-col items-center gap-2 px-6 py-10 text-center">
        <BookCheck :size="28" aria-hidden="true" class="text-accent" />
        <p class="text-sm font-bold text-ink">{{ ALL_ADDED_TITLE }}</p>
        <p class="max-w-sm text-xs text-ink-muted">{{ ALL_ADDED_HINT }}</p>
      </div>

      <div v-else-if="isNoMatch" class="flex flex-col items-center gap-2 px-6 py-10 text-center">
        <SearchX :size="28" aria-hidden="true" class="text-ink-muted" />
        <p class="text-sm text-ink">No subjects match “{{ searchText.trim() }}”.</p>
        <button type="button" :class="LINK_BUTTON_CLASS" @click="emit('update:searchText', '')">{{ CLEAR_SEARCH_LABEL }}</button>
      </div>

      <template v-else>
      <section v-for="subjectGroup in subjectGroups" :key="subjectGroup.type">
        <div class="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-3 py-1.5">
          <label
            v-if="subjectGroups.length > 1"
            class="flex cursor-pointer items-center gap-2 text-xs font-bold tracking-wider text-ink-muted uppercase"
          >
            <input
              type="checkbox"
              :class="CHECKBOX_CLASS"
              :checked="getState(subjectGroup.subjects) === SELECTION_ALL"
              :indeterminate="getState(subjectGroup.subjects) === SELECTION_SOME"
              @change="toggle(listSubjectIds(subjectGroup.subjects))"
            />
            {{ subjectGroup.label }}
          </label>
          <h3 v-else class="text-xs font-bold tracking-wider text-ink-muted uppercase">{{ subjectGroup.label }}</h3>
          <span class="text-xs text-ink-muted tabular-nums">
            {{ countSelected(subjectGroup.subjects) }} / {{ subjectGroup.subjects.length }}
          </span>
        </div>
        <ul>
          <li v-for="subject in subjectGroup.subjects" :key="subject.id" class="border-b border-line last:border-b-0">
            <label
              :class="[ROW_CLASS, isSelected(subject.id) ? 'border-accent bg-accent-soft' : 'border-transparent']"
            >
              <input
                type="checkbox"
                :class="CHECKBOX_CLASS"
                :checked="isSelected(subject.id)"
                @change="toggle([subject.id])"
              />
              <span class="w-20 shrink-0 font-mono text-xs font-semibold text-accent">{{ subject.code }}</span>
              <span class="min-w-0 flex-1 text-sm text-ink">{{ subject.name }}</span>
              <span class="shrink-0 rounded-full bg-parchment px-2 py-0.5 text-xs text-ink-muted tabular-nums">
                {{ formatWeeklyHours(subject.weekly_hours) }} h
              </span>
            </label>
          </li>
        </ul>
      </section>
      </template>
    </div>
    <p v-if="listError" :id="LIST_ERROR_ID" class="text-xs text-danger">{{ listError }}</p>
  </fieldset>
</template>
