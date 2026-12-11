<script setup>
import { computed, ref } from 'vue'
import StatutoryRowGrid from '@/components/StatutoryRowGrid.vue'
import StatutoryRowTable from '@/components/StatutoryRowTable.vue'
import TabList from '@/components/TabList.vue'
import {
  BIR_FREQUENCY_OPTIONS,
  ROW_COLUMNS_BY_AGENCY,
  listGroupApiRows,
} from '@/utils/statutoryTableDisplay.js'
import { BRACKET_GROUP_KEY, SINGLE_ROW_AGENCIES, getGroupRowOffset } from '@/utils/statutoryTableForm.js'

const BIR_AGENCY = 'bir_withholding'
const TAB_ID_PREFIX = 'bir-frequency'
const FREQUENCY_TABS = BIR_FREQUENCY_OPTIONS.map((frequencyOption) => ({ key: frequencyOption.value, label: frequencyOption.label }))

const props = defineProps({
  agency: { type: String, required: true },
  apiVersion: { type: Object, required: true },
  rowGroups: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isEditable: { type: Boolean, default: false },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:rowGroups'])

const activeFrequencyKey = ref(FREQUENCY_TABS[0].key)

const isBir = computed(() => props.agency === BIR_AGENCY)
const activeGroupKey = computed(() => (isBir.value ? activeFrequencyKey.value : BRACKET_GROUP_KEY))
const columns = computed(() => ROW_COLUMNS_BY_AGENCY[props.agency] ?? [])
const activeGroupRows = computed(() => props.rowGroups[activeGroupKey.value] ?? [])
const activeApiRows = computed(() => listGroupApiRows(props.apiVersion, activeGroupKey.value))
const rowOffset = computed(() => getGroupRowOffset({ agency: props.agency, row_groups: props.rowGroups }, activeGroupKey.value))
const canChangeRowCount = computed(() => !SINGLE_ROW_AGENCIES.includes(props.agency))
const panelId = computed(() => `${TAB_ID_PREFIX}-panel-${activeFrequencyKey.value}`)

function applyGroupRows(nextRows) {
  emit('update:rowGroups', { ...props.rowGroups, [activeGroupKey.value]: nextRows })
}
</script>

<template>
  <div>
    <TabList v-if="isBir" v-model="activeFrequencyKey" :tabs="FREQUENCY_TABS" :id-prefix="TAB_ID_PREFIX" />
    <div :id="isBir ? panelId : undefined" :role="isBir ? 'tabpanel' : undefined" class="px-4 py-3">
      <StatutoryRowGrid
        v-if="isEditable"
        :model-value="activeGroupRows"
        :columns="columns"
        :field-errors="fieldErrors"
        :row-offset="rowOffset"
        :can-change-row-count="canChangeRowCount"
        :is-disabled="isDisabled"
        @update:model-value="applyGroupRows"
      />
      <StatutoryRowTable v-else :rows="activeApiRows" :columns="columns" />
    </div>
  </div>
</template>
