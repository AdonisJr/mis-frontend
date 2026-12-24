<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import NotificationList from '@/components/NotificationList.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import TablePagination from '@/components/TablePagination.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchMyNotifications, markAllNotificationsRead, markNotificationRead } from '@/services/notificationService.js'
import {
  buildNotificationParams,
  buildNotificationRows,
  createNotificationFilters,
  formatUnreadText,
} from '@/utils/notificationDisplay.js'
import { FIRST_PAGE, isPageBeyondLast } from '@/utils/studentSearch.js'

const PAGE_TITLE = 'Notifications'
const UNREAD_ONLY_LABEL = 'Unread only'
const UNREAD_ONLY_ID = 'my-notifications-unread-only'
const MARK_ALL_LABEL = 'Mark all read'
const LOAD_FAILED_MESSAGE = 'Could not load your notifications.'
const UPDATE_FAILED_MESSAGE = 'Could not update the notification.'
const CHECKBOX_CLASS =
  'size-4 rounded-sm border-line accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const notifications = ref([])
const unreadCount = ref(0)
const filters = ref(createNotificationFilters())
const pageMeta = ref(createEmptyPageMeta())
const isLoading = ref(false)
const isBusy = ref(false)
let listRequestId = 0

const toast = useToast()
const router = useRouter()

const rows = computed(() => buildNotificationRows(notifications.value))
const unreadText = computed(() => formatUnreadText(unreadCount.value))
const isMarkAllDisabled = computed(() => isBusy.value || Number(unreadCount.value) === 0)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadNotifications() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchMyNotifications(buildNotificationParams(filters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = { ...filters.value, page: listResponse.meta.last_page }
      loadNotifications()
      return
    }
    notifications.value = listResponse?.notifications ?? []
    unreadCount.value = listResponse?.unread_count ?? 0
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function changeUnreadOnly(isUnreadOnly) {
  filters.value = { isUnreadOnly, page: FIRST_PAGE }
  loadNotifications()
}

function changePage(nextPage) {
  if (!Number.isInteger(nextPage) || nextPage < FIRST_PAGE) return
  filters.value = { ...filters.value, page: nextPage }
  loadNotifications()
}

async function runUpdate(updateCall) {
  if (isBusy.value) return
  isBusy.value = true
  try {
    await updateCall()
  } catch (error) {
    toastRequestError(error, UPDATE_FAILED_MESSAGE)
  } finally {
    isBusy.value = false
    loadNotifications()
  }
}

function markRead(notificationRow) {
  return runUpdate(() => markNotificationRead(notificationRow.id))
}

function markAllRead() {
  return runUpdate(markAllNotificationsRead)
}

function openNotification(notificationRow) {
  router.push({ name: notificationRow.routeName })
}

onMounted(loadNotifications)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
      <div>
        <h2 class="text-sm font-bold text-ink">{{ PAGE_TITLE }}</h2>
        <p class="text-xs text-ink-muted" aria-live="polite">{{ unreadText }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <label :for="UNREAD_ONLY_ID" class="inline-flex items-center gap-2 text-sm text-ink">
          <input
            :id="UNREAD_ONLY_ID"
            type="checkbox"
            :class="CHECKBOX_CLASS"
            :checked="filters.isUnreadOnly"
            :disabled="isLoading"
            @change="changeUnreadOnly($event.target.checked)"
          />
          {{ UNREAD_ONLY_LABEL }}
        </label>
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isMarkAllDisabled" @click="markAllRead">
          {{ MARK_ALL_LABEL }}
        </button>
      </div>
    </div>
    <SkeletonRegion v-if="isLoading && rows.length === 0" class="space-y-3 px-4 py-4">
      <SkeletonBlock height-class="h-10" />
      <SkeletonBlock height-class="h-10" />
    </SkeletonRegion>
    <NotificationList v-else :rows="rows" :is-busy="isBusy" @read="markRead" @open="openNotification" />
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
