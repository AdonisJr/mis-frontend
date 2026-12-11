<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import HolidayFilterBar from '@/components/HolidayFilterBar.vue'
import HolidayRowActions from '@/components/HolidayRowActions.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import HolidayFormModalView from '@/views/HolidayFormModalView.vue'
import { deleteHoliday, fetchHolidays } from '@/services/holidayService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import {
  HOLIDAY_COLUMNS,
  HOLIDAY_TYPE_OPTIONS,
  buildHolidayDeleteMessage,
  buildHolidayRows,
} from '@/utils/holidayDisplay.js'
import { listGenerateYearOptions } from '@/utils/payPeriodDisplay.js'

const SECTION_TITLE = 'Holidays'
const ADD_LABEL = 'Add holiday'
const ROW_KEY = 'key'
const EMPTY_TEXT = 'No holidays in this year.'
const DELETE_TITLE = 'Delete holiday'
const DELETE_CONFIRM_LABEL = 'Delete'
const YEAR_TEXT_LENGTH = 4
const LOAD_FAILED_MESSAGE = 'Could not load the holidays.'
const DELETE_SUCCESS_MESSAGE = 'Holiday deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the holiday.'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const currentYear = getManilaTodayIso(new Date()).slice(0, YEAR_TEXT_LENGTH)
const yearOptions = listGenerateYearOptions(currentYear)

const holidays = ref([])
const filters = ref({ year: currentYear, type: '' })
const isListLoading = ref(false)
const isFormOpen = ref(false)
const editingRecord = ref(null)
const deletingRecord = ref(null)
const isDeleting = ref(false)
let listRequestId = 0

const toast = useToast()

const rows = computed(() => buildHolidayRows(holidays.value))
const isDeleteConfirmOpen = computed(() => deletingRecord.value !== null)
const deleteMessage = computed(() => (deletingRecord.value === null ? '' : buildHolidayDeleteMessage(deletingRecord.value)))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function buildListParams() {
  const isKnownType = HOLIDAY_TYPE_OPTIONS.some((option) => option.value === filters.value.type)
  const listParams = { year: Number(filters.value.year) }
  if (isKnownType) listParams.type = filters.value.type
  return listParams
}

async function loadHolidays() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchHolidays(buildListParams())
    if (requestId !== listRequestId) return
    holidays.value = listResponse?.holidays ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

function changeFilter(filterKey, nextValue) {
  filters.value = { ...filters.value, [filterKey]: nextValue }
  loadHolidays()
}

function openCreateForm() {
  editingRecord.value = null
  isFormOpen.value = true
}

function openEditForm(holidayRow) {
  editingRecord.value = holidays.value.find((holiday) => holiday.id === holidayRow.id) ?? null
  isFormOpen.value = editingRecord.value !== null
}

function requestDelete(holidayRow) {
  deletingRecord.value = holidays.value.find((holiday) => holiday.id === holidayRow.id) ?? null
}

function handleSaved() {
  isFormOpen.value = false
  loadHolidays()
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingRecord.value = null
}

async function confirmDelete() {
  if (isDeleting.value || !deletingRecord.value) return
  isDeleting.value = true
  try {
    await deleteHoliday(deletingRecord.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deletingRecord.value = null
    loadHolidays()
  }
}

onMounted(loadHolidays)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="openCreateForm">
        <Plus :size="16" aria-hidden="true" />
        {{ ADD_LABEL }}
      </button>
    </div>
    <HolidayFilterBar
      :year="filters.year"
      :type="filters.type"
      :year-options="yearOptions"
      @update:year="changeFilter('year', $event)"
      @update:type="changeFilter('type', $event)"
    />
    <DataTable :columns="HOLIDAY_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isListLoading">
      <template #cell-date="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.dateText }}</span></template>
      <template #cell-name="{ row }"><span class="font-semibold">{{ row.name }}</span></template>
      <template #cell-type="{ row }">{{ row.typeText }}</template>
      <template #cell-pay="{ row }">{{ row.payText }}</template>
      <template #actions="{ row }">
        <HolidayRowActions :holiday="row" @edit="openEditForm(row)" @delete="requestDelete(row)" />
      </template>
    </DataTable>
  </section>

  <HolidayFormModalView :is-open="isFormOpen" :record="editingRecord" @close="isFormOpen = false" @saved="handleSaved" />

  <ConfirmDialog
    :is-open="isDeleteConfirmOpen"
    :title="DELETE_TITLE"
    :message="deleteMessage"
    :confirm-label="DELETE_CONFIRM_LABEL"
    is-destructive
    :is-loading="isDeleting"
    @confirm="confirmDelete"
    @cancel="cancelDelete"
  />
</template>
