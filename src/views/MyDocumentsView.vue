<script setup>
import { onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import EmployeeFileList from '@/components/EmployeeFileList.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { downloadMyDocumentFile, fetchMyDocuments, fetchMyProfile } from '@/services/meService.js'
import { useSelfProfileStore } from '@/stores/selfProfileStore.js'
import { downloadBlobFile } from '@/utils/csvExport.js'
import { EMPLOYEE_DOCUMENT_COLUMNS } from '@/utils/employeeFileDisplay.js'
import { readDownloadErrorOutcome } from '@/utils/fileDownloadError.js'
import { NO_RECORD_TEXT } from '@/utils/selfServiceDisplay.js'

const PAGE_TITLE = 'Documents you can download'
const EMPTY_TEXT = 'No documents to download.'
const LOAD_FAILED_MESSAGE = 'Could not load your documents.'
const DOWNLOAD_FAILED_MESSAGE = 'Could not download the file.'
const DOWNLOADED_MESSAGE = 'File downloaded.'

const documents = ref([])
const failureText = ref('')
const isLoading = ref(false)
const isDownloading = ref(false)
let listRequestId = 0

const toast = useToast()
const selfProfileStore = useSelfProfileStore()

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadDocuments() {
  const requestId = ++listRequestId
  isLoading.value = true
  failureText.value = ''
  try {
    const profileResponse = await fetchMyProfile()
    selfProfileStore.replaceProfile(profileResponse?.profile)
    const listResponse = await fetchMyDocuments()
    if (requestId !== listRequestId) return
    documents.value = listResponse?.documents ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    documents.value = []
    failureText.value = error.response?.status === HTTP_FORBIDDEN ? NO_RECORD_TEXT : LOAD_FAILED_MESSAGE
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

async function applyDownloadError(error) {
  const downloadOutcome = await readDownloadErrorOutcome(error, DOWNLOAD_FAILED_MESSAGE)
  if (downloadOutcome === null) return
  toast.error(downloadOutcome.message)
  if (downloadOutcome.shouldReload) loadDocuments()
}

async function downloadDocument(documentRow) {
  if (isDownloading.value) return
  isDownloading.value = true
  try {
    const documentBlob = await downloadMyDocumentFile(documentRow.id)
    downloadBlobFile(documentRow.file_name, documentBlob)
    toast.success(DOWNLOADED_MESSAGE)
  } catch (error) {
    await applyDownloadError(error)
  } finally {
    isDownloading.value = false
  }
}

onMounted(loadDocuments)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PAGE_TITLE }}</h2>
    </div>
    <p v-if="failureText" class="px-4 py-6 text-sm text-ink-muted" role="status">{{ failureText }}</p>
    <EmployeeFileList
      v-else
      :rows="documents"
      :columns="EMPLOYEE_DOCUMENT_COLUMNS"
      :empty-text="EMPTY_TEXT"
      :is-busy="isDownloading"
      :is-loading="isLoading"
      :can-delete="false"
      @download="downloadDocument"
    />
  </section>
</template>
