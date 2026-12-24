<script setup>
import { onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import TabList from '@/components/TabList.vue'
import MyDtrPanelView from '@/views/MyDtrPanelView.vue'
import MyTimekeepingRequestsPanelView from '@/views/MyTimekeepingRequestsPanelView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchMyProfile } from '@/services/meService.js'
import { useSelfProfileStore } from '@/stores/selfProfileStore.js'
import { NO_RECORD_TEXT } from '@/utils/selfServiceDisplay.js'

const TAB_DTR = 'dtr'
const TAB_CORRECTIONS = 'correction'
const TAB_OVERTIME = 'overtime'
const TAB_ID_PREFIX = 'my-time'
const TABS = Object.freeze([
  { value: TAB_DTR, label: 'DTR' },
  { value: TAB_CORRECTIONS, label: 'Corrections' },
  { value: TAB_OVERTIME, label: 'Overtime' },
])
const LOAD_FAILED_MESSAGE = 'Could not load your profile.'

const activeTab = ref(TAB_DTR)
const profile = ref(null)
const failureText = ref('')

const toast = useToast()
const selfProfileStore = useSelfProfileStore()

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

async function loadProfile() {
  try {
    const profileResponse = await fetchMyProfile()
    profile.value = profileResponse?.profile ?? null
    selfProfileStore.replaceProfile(profile.value)
  } catch (error) {
    failureText.value = error.response?.status === HTTP_FORBIDDEN ? NO_RECORD_TEXT : LOAD_FAILED_MESSAGE
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  }
}

onMounted(loadProfile)
</script>

<template>
  <p v-if="failureText" class="rounded-lg border border-line bg-surface px-4 py-6 text-sm text-ink-muted" role="status">
    {{ failureText }}
  </p>
  <section v-else-if="profile" class="rounded-lg border border-line bg-surface">
    <TabList v-model="activeTab" :tabs="TABS" :id-prefix="TAB_ID_PREFIX" />
    <div v-if="activeTab === TAB_DTR" v-bind="getPanelProps(TAB_DTR)">
      <MyDtrPanelView />
    </div>
    <div v-if="activeTab === TAB_CORRECTIONS" v-bind="getPanelProps(TAB_CORRECTIONS)">
      <MyTimekeepingRequestsPanelView :kind="TAB_CORRECTIONS" :profile="profile" />
    </div>
    <div v-if="activeTab === TAB_OVERTIME" v-bind="getPanelProps(TAB_OVERTIME)">
      <MyTimekeepingRequestsPanelView :kind="TAB_OVERTIME" :profile="profile" />
    </div>
  </section>
</template>
