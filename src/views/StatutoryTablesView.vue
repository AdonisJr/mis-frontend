<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import ContributionTimingPanelView from '@/views/ContributionTimingPanelView.vue'
import DataTable from '@/components/DataTable.vue'
import StatutoryPreviewPanelView from '@/views/StatutoryPreviewPanelView.vue'
import StatutoryTableCopyModalView from '@/views/StatutoryTableCopyModalView.vue'
import StatutoryVersionRowActions from '@/components/StatutoryVersionRowActions.vue'
import TabList from '@/components/TabList.vue'
import TablePagination from '@/components/TablePagination.vue'
import { STATUTORY_TABLE_VERSION_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchStatutoryTables } from '@/services/statutoryTableService.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { FIRST_PAGE, isPageBeyondLast } from '@/utils/studentSearch.js'
import {
  STATUTORY_AGENCY_OPTIONS,
  VERSION_LIST_COLUMNS,
  formatEffectiveTo,
  getVersionStatusChip,
  readAgencyQuery,
} from '@/utils/statutoryTableDisplay.js'

const ROW_KEY = 'id'
const TAB_ID_PREFIX = 'statutory-agency'
const SECTION_TITLE = 'Statutory tables'
const EMPTY_TEXT = 'No versions for this agency yet.'
const LOAD_FAILED_MESSAGE = 'Could not load the statutory tables.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const AGENCY_TABS = STATUTORY_AGENCY_OPTIONS.map((agencyOption) => ({ key: agencyOption.value, label: agencyOption.label }))

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const route = useRoute()
const router = useRouter()
const toast = useToast()

const versions = ref([])
const pageMeta = ref(createEmptyPageMeta())
const currentPage = ref(FIRST_PAGE)
const isListLoading = ref(false)
const copySourceVersion = ref(null)
let versionsRequestId = 0

const activeAgency = computed(() => readAgencyQuery(route.query.agency))
const isCopyOpen = computed(() => copySourceVersion.value !== null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadVersions() {
  const requestId = ++versionsRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchStatutoryTables({ agency: activeAgency.value, page: currentPage.value })
    if (requestId !== versionsRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      currentPage.value = listResponse.meta.last_page
      loadVersions()
      return
    }
    versions.value = listResponse?.statutory_tables ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== versionsRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === versionsRequestId) isListLoading.value = false
  }
}

function changeAgency(nextAgency) {
  router.replace({ query: { agency: nextAgency } })
}

function changePage(nextPage) {
  currentPage.value = nextPage
  loadVersions()
}

function openVersion(version) {
  router.push({ name: STATUTORY_TABLE_VERSION_ROUTE_NAME, params: { versionId: String(version.id) } })
}

function openCopyModal(version) {
  copySourceVersion.value = version
}

function closeCopyModal() {
  copySourceVersion.value = null
}

function openCreatedVersion(createdVersion) {
  copySourceVersion.value = null
  if (createdVersion) openVersion(createdVersion)
}

watch(
  activeAgency,
  () => {
    currentPage.value = FIRST_PAGE
    versions.value = []
    loadVersions()
  },
  { immediate: true },
)
</script>

<template>
  <div class="space-y-4">
    <section class="rounded-lg border border-line bg-surface">
      <div class="border-b border-line px-4 py-3">
        <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
      </div>
      <TabList :model-value="activeAgency" :tabs="AGENCY_TABS" :id-prefix="TAB_ID_PREFIX" @update:model-value="changeAgency" />
      <div :id="`${TAB_ID_PREFIX}-panel-${activeAgency}`" role="tabpanel">
        <DataTable
          :columns="VERSION_LIST_COLUMNS"
          :rows="versions"
          :row-key="ROW_KEY"
          :empty-text="EMPTY_TEXT"
          :is-loading="isListLoading"
        >
          <template #cell-effective_from="{ value }">
            <span class="whitespace-nowrap">{{ formatDisplayDate(value) }}</span>
          </template>
          <template #cell-effective_to="{ value }">
            <span class="whitespace-nowrap">{{ formatEffectiveTo(value) }}</span>
          </template>
          <template #cell-status="{ value }">
            <span :class="[CHIP_CLASS, getVersionStatusChip(value).colorClass]">{{ getVersionStatusChip(value).label }}</span>
          </template>
          <template #actions="{ row }">
            <StatutoryVersionRowActions :version="row" @open="openVersion" @copy="openCopyModal" />
          </template>
        </DataTable>
        <TablePagination
          v-if="pageMeta.total > 0"
          :current-page="pageMeta.current_page"
          :last-page="pageMeta.last_page"
          :per-page="pageMeta.per_page"
          :total="pageMeta.total"
          :is-disabled="isListLoading"
          @change-page="changePage"
        />
      </div>
    </section>

    <div class="grid gap-4 lg:grid-cols-2">
      <StatutoryPreviewPanelView />
      <ContributionTimingPanelView />
    </div>

    <StatutoryTableCopyModalView
      :is-open="isCopyOpen"
      :source-version="copySourceVersion"
      @close="closeCopyModal"
      @created="openCreatedVersion"
    />
  </div>
</template>
