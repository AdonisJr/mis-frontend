<script setup>
import { onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import TablePagination from '@/components/TablePagination.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchMyCloseouts } from '@/services/closeoutService.js'
import { MY_CLOSEOUT_COLUMNS, formatOverShort, getCloseoutStatusChip } from '@/utils/closeoutDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatTimestampDate } from '@/utils/assessmentDisplay.js'
import { FIRST_PAGE, isPageBeyondLast } from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const PANEL_TITLE = 'My past day-ends'
const EMPTY_TEXT = 'No day-ends yet.'
const LOAD_FAILED_MESSAGE = 'Could not load your past day-ends.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_BUTTON_CLASS =
  'rounded-md font-semibold text-accent tabular-nums hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const props = defineProps({
  refreshKey: { type: Number, default: 0 },
})

const emit = defineEmits(['open-date'])

const closeouts = ref([])
const pageMeta = ref({ current_page: 1, last_page: 1, per_page: 15, total: 0 })
const currentPage = ref(FIRST_PAGE)
const isLoading = ref(false)
let requestId = 0

const toast = useToast()

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadCloseouts() {
  const thisRequestId = ++requestId
  isLoading.value = true
  try {
    const listResponse = await fetchMyCloseouts({ page: currentPage.value })
    if (thisRequestId !== requestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      currentPage.value = listResponse.meta.last_page
      loadCloseouts()
      return
    }
    closeouts.value = listResponse?.cashier_closeouts ?? []
    pageMeta.value = listResponse?.meta ?? pageMeta.value
  } catch (error) {
    if (thisRequestId !== requestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (thisRequestId === requestId) isLoading.value = false
  }
}

function changePage(nextPage) {
  currentPage.value = nextPage
  loadCloseouts()
}

onMounted(loadCloseouts)
watch(() => props.refreshKey, loadCloseouts)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
    </div>
    <DataTable :columns="MY_CLOSEOUT_COLUMNS" :rows="closeouts" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-business_date="{ row }">
        <button type="button" :class="LINK_BUTTON_CLASS" @click="emit('open-date', row.business_date)">
          {{ formatDisplayDate(row.business_date) }}
        </button>
      </template>
      <template #cell-status="{ row }">
        <span v-if="getCloseoutStatusChip(row.status)" :class="[CHIP_CLASS, getCloseoutStatusChip(row.status).colorClass]">
          {{ getCloseoutStatusChip(row.status).label }}
        </span>
      </template>
      <template #cell-over_short="{ row }">
        <span class="tabular-nums">{{ formatOverShort(row.over_short) }}</span>
      </template>
      <template #cell-submitted_at="{ row }">
        <span class="tabular-nums">{{ formatTimestampDate(row.submitted_at) }}</span>
      </template>
    </DataTable>
    <TablePagination
      v-if="pageMeta.total > 0"
      :current-page="pageMeta.current_page"
      :last-page="pageMeta.last_page"
      :per-page="pageMeta.per_page"
      :total="pageMeta.total"
      :is-disabled="isLoading"
      @change-page="changePage"
    />
  </section>
</template>
