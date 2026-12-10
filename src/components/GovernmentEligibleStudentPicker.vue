<script setup>
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import SkeletonItemList from '@/components/SkeletonItemList.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'

const GROUP_LABEL = 'Students on this claim'
const SELECT_ALL_LABEL = 'Select all'
const SKELETON_STUDENT_COUNT = 5
const SKELETON_LIST_CLASS = 'max-h-72 space-y-1 overflow-y-auto'
const SKELETON_ITEM_CLASS = 'flex items-center gap-3 rounded-md border border-line px-3 py-2'
const EMPTY_TEXT = 'No eligible students for this school year and program.'
const CHECKBOX_CLASS =
  'size-4 rounded-md border-line accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const props = defineProps({
  rows: { type: Array, required: true },
  selectedCount: { type: Number, required: true },
  totalText: { type: String, required: true },
  isLoading: { type: Boolean, default: false },
  errorText: { type: String, default: '' },
  rowErrors: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['toggle', 'toggle-all'])

function isEverySelected() {
  return props.rows.length > 0 && props.selectedCount === props.rows.length
}
</script>

<template>
  <fieldset class="space-y-2">
    <legend class="mb-1 text-sm font-semibold text-ink">{{ GROUP_LABEL }}</legend>
    <SkeletonRegion v-if="isLoading" class="space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="flex h-5 items-center gap-2">
          <SkeletonBlock width-class="w-4" height-class="h-4" />
          <SkeletonBlock width-class="w-20" />
        </span>
        <span class="flex h-4 items-center"><SkeletonBlock width-class="w-32" height-class="h-3" /></span>
      </div>
      <SkeletonItemList
        :item-count="SKELETON_STUDENT_COUNT"
        :list-class="SKELETON_LIST_CLASS"
        :item-class="SKELETON_ITEM_CLASS"
        has-checkbox
      />
    </SkeletonRegion>
    <p v-else-if="rows.length === 0" class="text-sm text-ink-muted">{{ EMPTY_TEXT }}</p>
    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <label class="flex items-center gap-2 text-sm font-semibold text-ink">
          <input
            type="checkbox"
            :checked="isEverySelected()"
            :class="CHECKBOX_CLASS"
            @change="emit('toggle-all', $event.target.checked)"
          />
          {{ SELECT_ALL_LABEL }}
        </label>
        <p class="text-xs tabular-nums text-ink-muted">{{ selectedCount }} selected · {{ totalText }}</p>
      </div>
      <div class="max-h-72 space-y-1 overflow-y-auto">
        <div v-for="row in rows" :key="row.key" class="rounded-md border border-line px-3 py-2">
          <label class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink">
            <input type="checkbox" :checked="row.isSelected" :class="CHECKBOX_CLASS" @change="emit('toggle', row.studentId)" />
            <span class="min-w-0 flex-1 font-semibold">{{ row.studentName }}</span>
            <span class="text-xs tabular-nums text-ink-muted">{{ row.lrn }}</span>
            <span class="text-xs text-ink-muted">{{ row.referenceText }}</span>
            <span class="font-semibold tabular-nums">{{ row.amountText }}</span>
          </label>
          <p v-if="rowErrors[row.studentId]" role="alert" class="mt-1 text-xs text-danger">
            {{ rowErrors[row.studentId] }}
          </p>
        </div>
      </div>
    </template>
    <p v-if="errorText !== ''" role="alert" class="text-xs text-danger">{{ errorText }}</p>
  </fieldset>
</template>
