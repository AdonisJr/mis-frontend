<script setup>
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { HandCoins, Link2, Nfc, Pencil, Printer, Trash2, Unlink2, UserMinus, UserPlus } from '@lucide/vue'
import HrEmployeeDetailFields from '@/components/HrEmployeeDetailFields.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import SkeletonPanel from '@/components/SkeletonPanel.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import TabList from '@/components/TabList.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import EmployeeBenefitsPanelView from '@/views/EmployeeBenefitsPanelView.vue'
import EmployeeContractsPanelView from '@/views/EmployeeContractsPanelView.vue'
import EmployeeCreateLoginModalView from '@/views/EmployeeCreateLoginModalView.vue'
import EmployeeDependentsPanelView from '@/views/EmployeeDependentsPanelView.vue'
import EmployeeDocumentsPanelView from '@/views/EmployeeDocumentsPanelView.vue'
import EmployeeHistoryPanelView from '@/views/EmployeeHistoryPanelView.vue'
import EmployeeLeavePanelView from '@/views/EmployeeLeavePanelView.vue'
import EmployeeLinkUserModalView from '@/views/EmployeeLinkUserModalView.vue'
import EmployeeLoansPanelView from '@/views/EmployeeLoansPanelView.vue'
import EmployeeOnboardingPanelView from '@/views/EmployeeOnboardingPanelView.vue'
import EmployeeReviewsPanelView from '@/views/EmployeeReviewsPanelView.vue'
import EmployeePayslipsPanelView from '@/views/EmployeePayslipsPanelView.vue'
import EmployeePaySchedulePanelView from '@/views/EmployeePaySchedulePanelView.vue'
import EmployeeRateChangeModalView from '@/views/EmployeeRateChangeModalView.vue'
import EmployeeRecurringItemsPanelView from '@/views/EmployeeRecurringItemsPanelView.vue'
import EmployeeSensitiveFieldsPanelView from '@/views/EmployeeSensitiveFieldsPanelView.vue'
import EmployeeSeparateModalView from '@/views/EmployeeSeparateModalView.vue'
import EmployeeWorkSchedulePanelView from '@/views/EmployeeWorkSchedulePanelView.vue'
import HrEmployeeFormModalView from '@/views/HrEmployeeFormModalView.vue'
import RfidAssignModalView from '@/views/RfidAssignModalView.vue'
import { CERTIFICATE_OF_EMPLOYMENT_ROUTE_NAME, EMPLOYEES_ROUTE_NAME, FINAL_PAY_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { fetchEmployeeDocumentFile } from '@/services/employeeDocumentService.js'
import { fetchEmploymentContractFile } from '@/services/employmentContractService.js'
import { deleteHrEmployee, fetchHrEmployee, unlinkEmployeeUser } from '@/services/hrEmployeeService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  buildEmployeeDeleteMessage,
  buildEmploymentRows,
  buildPayRows,
  buildPersonalRows,
  buildUnlinkMessage,
  formatEmployeeName,
  getEmploymentStatusChip,
  isSeparatedEmployee,
} from '@/utils/hrEmployeeDisplay.js'
import {
  NO_CARD_LABEL,
  RFID_ACTION_SCAN,
  RFID_ACTION_UNASSIGN,
  RFID_HOLDER_EMPLOYEE,
  buildEmployeeCardHolder,
} from '@/utils/rfidDisplay.js'
import { BANK_ACCOUNT_KEYS, GOVERNMENT_ID_KEYS } from '@/utils/sensitiveFieldDisplay.js'

const TAB_ID_PREFIX = 'employee-detail'
const TAB_PERSONAL = 'personal'
const TAB_EMPLOYMENT = 'employment'
const TAB_GOVERNMENT_IDS = 'government-ids'
const TAB_PAY = 'pay'
const TAB_DOCUMENTS = 'documents'
const TAB_CONTRACTS = 'contracts'
const TAB_HISTORY = 'history'
const TAB_RECURRING_ITEMS = 'recurring-items'
const TAB_LOANS = 'loans'
const TAB_LEAVE = 'leave'
const TAB_PAYSLIPS = 'payslips'
const TAB_ONBOARDING = 'onboarding'
const TAB_REVIEWS = 'reviews'
const TAB_DEPENDENTS = 'dependents'
const TAB_BENEFITS = 'benefits'
const TABS = Object.freeze([
  { key: TAB_PERSONAL, label: 'Personal' },
  { key: TAB_EMPLOYMENT, label: 'Employment' },
  { key: TAB_GOVERNMENT_IDS, label: 'Government IDs' },
  { key: TAB_PAY, label: 'Pay' },
  { key: TAB_DOCUMENTS, label: 'Documents' },
  { key: TAB_CONTRACTS, label: 'Contracts' },
  { key: TAB_HISTORY, label: 'History' },
  { key: TAB_RECURRING_ITEMS, label: 'Recurring items' },
  { key: TAB_LOANS, label: 'Loans' },
  { key: TAB_LEAVE, label: 'Leave' },
  { key: TAB_PAYSLIPS, label: 'Payslips' },
  { key: TAB_ONBOARDING, label: 'Onboarding' },
  { key: TAB_REVIEWS, label: 'Reviews' },
  { key: TAB_DEPENDENTS, label: 'Dependents' },
  { key: TAB_BENEFITS, label: 'Benefits' },
])
const HTTP_NOT_FOUND = 404
const BACK_LABEL = 'Back to employees'
const NO_LOGIN_TEXT = 'No linked login'
const NO_CARD_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const UNLINK_TITLE = 'Unlink login'
const DELETE_TITLE = 'Delete employee'
const DOWNLOAD_ANCHOR_HIDDEN_CLASS = 'hidden'

const LOAD_FAILED_MESSAGE = 'Could not load the employee.'
const UNLINK_SUCCESS_MESSAGE = 'Login unlinked.'
const UNLINK_FAILED_MESSAGE = 'Could not unlink the login.'
const DELETE_SUCCESS_MESSAGE = 'Employee deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the employee.'
const DOWNLOAD_FAILED_MESSAGE = 'Could not download the file.'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const employee = ref(null)
const activeTab = ref(TAB_PERSONAL)
const isLoading = ref(false)
const reloadKey = ref(0)
const isEditOpen = ref(false)
const isLinkOpen = ref(false)
const isCreateLoginOpen = ref(false)
const isSeparateOpen = ref(false)
const isRateOpen = ref(false)
const isUnlinkOpen = ref(false)
const isDeleteOpen = ref(false)
const isUnlinking = ref(false)
const isDeleting = ref(false)
const isDownloading = ref(false)
const cardAction = ref(null)
let employeeRequestId = 0

const employeeId = computed(() => Number(route.params.employeeId))
const isSeparated = computed(() => isSeparatedEmployee(employee.value))
const statusChip = computed(() => getEmploymentStatusChip(employee.value?.employment_status))
const personalRows = computed(() => (employee.value ? buildPersonalRows(employee.value) : []))
const employmentRows = computed(() => (employee.value ? buildEmploymentRows(employee.value) : []))
const payRows = computed(() => (employee.value ? buildPayRows(employee.value) : []))
const unlinkMessage = computed(() => buildUnlinkMessage(employee.value))
const deleteMessage = computed(() => buildEmployeeDeleteMessage(employee.value))
const employeeCardHolder = computed(() => (cardAction.value ? buildEmployeeCardHolder(employee.value) : null))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function getPanelProps(tabKey) {
  return {
    id: `${TAB_ID_PREFIX}-panel-${tabKey}`,
    role: 'tabpanel',
    'aria-labelledby': `${TAB_ID_PREFIX}-tab-${tabKey}`,
  }
}

function readRequestedTab() {
  return TABS.some((tab) => tab.key === route.query.tab) ? route.query.tab : TAB_PERSONAL
}

async function loadEmployee() {
  const requestId = ++employeeRequestId
  isLoading.value = true
  try {
    const employeeResponse = await fetchHrEmployee(employeeId.value)
    if (requestId !== employeeRequestId) return
    employee.value = employeeResponse?.employee ?? null
  } catch (error) {
    if (requestId !== employeeRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
    if (error.response?.status === HTTP_NOT_FOUND) router.replace({ name: EMPLOYEES_ROUTE_NAME })
  } finally {
    if (requestId === employeeRequestId) isLoading.value = false
  }
}

function reloadAll() {
  reloadKey.value += 1
  loadEmployee()
}

function closeAndReload(closeModal) {
  closeModal()
  reloadAll()
}

function handleEdited() {
  closeAndReload(() => (isEditOpen.value = false))
}

function handleLinked() {
  closeAndReload(() => (isLinkOpen.value = false))
}

function handleLoginCreated() {
  closeAndReload(() => (isCreateLoginOpen.value = false))
}

function handleSeparated() {
  closeAndReload(() => (isSeparateOpen.value = false))
}

function handleRateSaved() {
  closeAndReload(() => (isRateOpen.value = false))
}

async function confirmUnlink() {
  if (isUnlinking.value) return
  isUnlinking.value = true
  try {
    await unlinkEmployeeUser(employee.value.id)
    toast.success(UNLINK_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, UNLINK_FAILED_MESSAGE)
  } finally {
    isUnlinking.value = false
    isUnlinkOpen.value = false
    reloadAll()
  }
}

async function confirmDelete() {
  if (isDeleting.value) return
  isDeleting.value = true
  try {
    await deleteHrEmployee(employee.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
    router.push({ name: EMPLOYEES_ROUTE_NAME })
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
    isDeleteOpen.value = false
    reloadAll()
  } finally {
    isDeleting.value = false
  }
}

// the object URL is revoked right after the click so no file stays in memory
function saveFileBlob(fileBlob, fileName) {
  const objectUrl = URL.createObjectURL(fileBlob)
  const downloadLink = document.createElement('a')
  downloadLink.href = objectUrl
  downloadLink.download = fileName
  downloadLink.className = DOWNLOAD_ANCHOR_HIDDEN_CLASS
  document.body.appendChild(downloadLink)
  downloadLink.click()
  downloadLink.remove()
  URL.revokeObjectURL(objectUrl)
}

async function downloadFile(fetchFile, row) {
  if (isDownloading.value) return
  isDownloading.value = true
  try {
    saveFileBlob(await fetchFile(row.id), row.file_name)
  } catch (error) {
    // a blob error body is unreadable, so the message is fixed; the list reloads in case the file is gone
    const status = error.response?.status
    if (status !== HTTP_UNAUTHORIZED && status !== HTTP_FORBIDDEN) toast.error(DOWNLOAD_FAILED_MESSAGE)
    reloadKey.value += 1
  } finally {
    isDownloading.value = false
  }
}

function downloadDocument(row) {
  return downloadFile(fetchEmployeeDocumentFile, row)
}

function downloadContract(row) {
  return downloadFile(fetchEmploymentContractFile, row)
}

watch(
  employeeId,
  () => {
    employee.value = null
    activeTab.value = readRequestedTab()
    loadEmployee()
  },
  { immediate: true },
)
</script>

<template>
  <SkeletonRegion v-if="isLoading && !employee" class="space-y-4">
    <SkeletonPanel has-chip :action-count="3">
      <SkeletonFieldList :field-count="6" grid-class="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2" />
    </SkeletonPanel>
  </SkeletonRegion>

  <template v-if="employee">
    <div class="space-y-4">
      <RouterLink :to="{ name: EMPLOYEES_ROUTE_NAME }" :class="LINK_CLASS">{{ BACK_LABEL }}</RouterLink>

      <section class="rounded-lg border border-line bg-surface">
        <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div class="min-w-0">
            <p class="font-mono text-xs text-ink-muted">{{ employee.employee_no }}</p>
            <h2 class="flex flex-wrap items-center gap-2 font-display text-lg font-semibold text-ink">
              {{ formatEmployeeName(employee) }}
              <span :class="[CHIP_CLASS, statusChip.colorClass]">{{ statusChip.label }}</span>
            </h2>
            <p class="text-xs text-ink-muted">{{ employee.user ? employee.user.email : NO_LOGIN_TEXT }}</p>
            <p class="text-xs text-ink-muted">
              Card
              <span v-if="employee.rfid" class="font-mono text-xs text-ink">{{ employee.rfid }}</span>
              <span v-else :class="[CHIP_CLASS, NO_CARD_CHIP_CLASS]">{{ NO_CARD_LABEL }}</span>
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <template v-if="!isSeparated">
              <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="isEditOpen = true">
                <Pencil :size="16" aria-hidden="true" />
                Edit
              </button>
              <button v-if="!employee.user" type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="isCreateLoginOpen = true">
                <UserPlus :size="16" aria-hidden="true" />
                Create login
              </button>
              <button v-if="!employee.user" type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="isLinkOpen = true">
                <Link2 :size="16" aria-hidden="true" />
                Link login
              </button>
              <button v-if="employee.user" type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="isUnlinkOpen = true">
                <Unlink2 :size="16" aria-hidden="true" />
                Unlink login
              </button>
              <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-danger" @click="isSeparateOpen = true">
                <UserMinus :size="16" aria-hidden="true" />
                Separate
              </button>
              <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="cardAction = RFID_ACTION_SCAN">
                <Nfc :size="16" aria-hidden="true" />
                Assign card
              </button>
              <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-danger" @click="isDeleteOpen = true">
                <Trash2 :size="16" aria-hidden="true" />
                Delete
              </button>
            </template>
            <RouterLink
              :to="{ name: CERTIFICATE_OF_EMPLOYMENT_ROUTE_NAME, params: { employeeId: String(employee.id) } }"
              :class="SECONDARY_BUTTON_CLASS"
              class="text-ink"
            >
              <Printer :size="16" aria-hidden="true" />
              Certificate of employment
            </RouterLink>
            <RouterLink
              v-if="isSeparated"
              :to="{ name: FINAL_PAY_DETAIL_ROUTE_NAME, params: { employeeId: String(employee.id) } }"
              :class="SECONDARY_BUTTON_CLASS"
              class="text-ink"
            >
              <HandCoins :size="16" aria-hidden="true" />
              Final pay
            </RouterLink>
            <button v-if="employee.rfid" type="button" :class="SECONDARY_BUTTON_CLASS" class="text-danger" @click="cardAction = RFID_ACTION_UNASSIGN">
              <Nfc :size="16" aria-hidden="true" />
              Remove card
            </button>
          </div>
        </div>
      </section>

      <section class="rounded-lg border border-line bg-surface">
        <TabList v-model="activeTab" :tabs="TABS" :id-prefix="TAB_ID_PREFIX" />

        <div v-if="activeTab === TAB_PERSONAL" v-bind="getPanelProps(TAB_PERSONAL)" class="px-4 py-4">
          <HrEmployeeDetailFields :rows="personalRows" />
        </div>
        <div v-if="activeTab === TAB_EMPLOYMENT" v-bind="getPanelProps(TAB_EMPLOYMENT)" class="space-y-4 px-4 py-4">
          <HrEmployeeDetailFields :rows="employmentRows" />
          <EmployeeWorkSchedulePanelView :key="reloadKey" :employee-id="employee.id" :is-read-only="isSeparated" />
        </div>
        <div v-if="activeTab === TAB_GOVERNMENT_IDS" v-bind="getPanelProps(TAB_GOVERNMENT_IDS)" class="px-4 py-4">
          <EmployeeSensitiveFieldsPanelView :employee="employee" :field-keys="GOVERNMENT_ID_KEYS" />
        </div>
        <div v-if="activeTab === TAB_PAY" v-bind="getPanelProps(TAB_PAY)" class="space-y-4 px-4 py-4">
          <div v-if="!isSeparated" class="flex justify-end">
            <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="isRateOpen = true">
              Change rate
            </button>
          </div>
          <HrEmployeeDetailFields :rows="payRows" />
          <EmployeeSensitiveFieldsPanelView :employee="employee" :field-keys="BANK_ACCOUNT_KEYS" />
          <EmployeePaySchedulePanelView :key="reloadKey" :employee-id="employee.id" :is-read-only="isSeparated" />
        </div>
        <div v-if="activeTab === TAB_DOCUMENTS" v-bind="getPanelProps(TAB_DOCUMENTS)">
          <EmployeeDocumentsPanelView
            :key="reloadKey"
            :employee-id="employee.id"
            :is-download-busy="isDownloading"
            @download="downloadDocument"
          />
        </div>
        <div v-if="activeTab === TAB_CONTRACTS" v-bind="getPanelProps(TAB_CONTRACTS)">
          <EmployeeContractsPanelView
            :key="reloadKey"
            :employee-id="employee.id"
            :is-download-busy="isDownloading"
            @download="downloadContract"
          />
        </div>
        <div v-if="activeTab === TAB_RECURRING_ITEMS" v-bind="getPanelProps(TAB_RECURRING_ITEMS)">
          <EmployeeRecurringItemsPanelView :key="reloadKey" :employee-id="employee.id" :is-read-only="isSeparated" />
        </div>
        <div v-if="activeTab === TAB_LOANS" v-bind="getPanelProps(TAB_LOANS)">
          <EmployeeLoansPanelView :key="reloadKey" :employee-id="employee.id" :is-read-only="isSeparated" />
        </div>
        <div v-if="activeTab === TAB_LEAVE" v-bind="getPanelProps(TAB_LEAVE)">
          <EmployeeLeavePanelView :key="reloadKey" :employee="employee" :is-read-only="isSeparated" />
        </div>
        <div v-if="activeTab === TAB_PAYSLIPS" v-bind="getPanelProps(TAB_PAYSLIPS)">
          <EmployeePayslipsPanelView :key="reloadKey" :employee-id="employee.id" />
        </div>
        <div v-if="activeTab === TAB_ONBOARDING" v-bind="getPanelProps(TAB_ONBOARDING)">
          <EmployeeOnboardingPanelView :key="reloadKey" :employee-id="employee.id" :is-read-only="isSeparated" />
        </div>
        <div v-if="activeTab === TAB_REVIEWS" v-bind="getPanelProps(TAB_REVIEWS)">
          <EmployeeReviewsPanelView :key="reloadKey" :employee-id="employee.id" />
        </div>
        <div v-if="activeTab === TAB_DEPENDENTS" v-bind="getPanelProps(TAB_DEPENDENTS)">
          <EmployeeDependentsPanelView :key="reloadKey" :employee-id="employee.id" :is-read-only="isSeparated" @stale="reloadAll" />
        </div>
        <div v-if="activeTab === TAB_BENEFITS" v-bind="getPanelProps(TAB_BENEFITS)">
          <EmployeeBenefitsPanelView :key="reloadKey" :employee-id="employee.id" :is-read-only="isSeparated" @stale="reloadAll" />
        </div>
        <div v-if="activeTab === TAB_HISTORY" v-bind="getPanelProps(TAB_HISTORY)">
          <EmployeeHistoryPanelView :key="reloadKey" :employee-id="employee.id" />
        </div>
      </section>
    </div>

    <HrEmployeeFormModalView :is-open="isEditOpen" :employee="employee" @close="isEditOpen = false" @saved="handleEdited" />
    <EmployeeCreateLoginModalView
      :is-open="isCreateLoginOpen"
      :employee="employee"
      @close="isCreateLoginOpen = false"
      @created="handleLoginCreated"
    />
    <EmployeeLinkUserModalView :is-open="isLinkOpen" :employee="employee" @close="isLinkOpen = false" @saved="handleLinked" />
    <EmployeeSeparateModalView
      :is-open="isSeparateOpen"
      :employee="employee"
      @close="isSeparateOpen = false"
      @saved="handleSeparated"
    />
    <EmployeeRateChangeModalView :is-open="isRateOpen" :employee="employee" @close="isRateOpen = false" @saved="handleRateSaved" />
    <RfidAssignModalView
      :card-holder="employeeCardHolder"
      :holder-kind="RFID_HOLDER_EMPLOYEE"
      :start-action="cardAction ?? RFID_ACTION_SCAN"
      @close="cardAction = null"
      @changed="reloadAll"
    />

    <ConfirmDialog
      :is-open="isUnlinkOpen"
      :title="UNLINK_TITLE"
      :message="unlinkMessage"
      confirm-label="Unlink"
      is-destructive
      :is-loading="isUnlinking"
      @confirm="confirmUnlink"
      @cancel="isUnlinkOpen = false"
    />
    <ConfirmDialog
      :is-open="isDeleteOpen"
      :title="DELETE_TITLE"
      :message="deleteMessage"
      confirm-label="Delete"
      is-destructive
      :is-loading="isDeleting"
      @confirm="confirmDelete"
      @cancel="isDeleteOpen = false"
    />
  </template>
</template>
