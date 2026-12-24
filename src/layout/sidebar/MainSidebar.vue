<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { PanelLeftClose, PanelLeftOpen, X } from '@lucide/vue'
import SchoolEmblem from '@/components/SchoolEmblem.vue'
import { LOGIN_ROUTE_NAME } from '@/routeNames.js'
import { useAuthStore } from '@/stores/authStore.js'
import { PROFILE_SESSION_ENDED, useSelfProfileStore } from '@/stores/selfProfileStore.js'
import {
  NAV_ITEMS,
  NAV_ROW_HEADING,
  buildNavRows,
  hideHeadOnlyItems,
  isMeRouteName,
  listVisibleNavItems,
} from '@/layout/sidebar/navConfig.js'

const SESSION_ENDED_MESSAGE = 'Your session has ended. Please log in again.'

const props = defineProps({
  isCollapsed: { type: Boolean, default: false },
  isDrawerOpen: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle-collapse', 'close-drawer'])

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const selfProfileStore = useSelfProfileStore()
const closeButton = ref(null)

const navRows = computed(() =>
  buildNavRows(hideHeadOnlyItems(listVisibleNavItems(NAV_ITEMS, authStore.userRoles), selfProfileStore.isDepartmentHead)),
)
const collapsedHiddenClass = computed(() => (props.isCollapsed ? 'md:hidden' : ''))
const headerClass = computed(() => (props.isCollapsed ? 'md:flex-col md:gap-2' : ''))
const drawerClass = computed(() =>
  props.isDrawerOpen ? 'visible translate-x-0' : 'invisible -translate-x-full md:visible md:translate-x-0',
)
const widthClass = computed(() => (props.isCollapsed ? 'md:w-16' : 'md:w-58'))
const collapseLabel = computed(() => (props.isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'))

function isActiveItem(navItem) {
  return route.name === navItem.routeName
}

async function refreshProfile() {
  if ((await selfProfileStore.loadProfile()) !== PROFILE_SESSION_ENDED) return
  toast.error(SESSION_ENDED_MESSAGE)
  router.push({ name: LOGIN_ROUTE_NAME })
}

function focusCloseButton() {
  closeButton.value?.focus()
}

onMounted(refreshProfile)

// a head assigned or removed mid-session sees Approvals appear or disappear on the next entry into the Me group
watch(
  () => route.name,
  (routeName, previousName) => {
    if (isMeRouteName(routeName) && !isMeRouteName(previousName)) refreshProfile()
  },
)

defineExpose({ focusCloseButton })
</script>

<template>
  <div v-if="isDrawerOpen" class="fixed inset-0 z-30 bg-ink/40 md:hidden" aria-hidden="true" @click="emit('close-drawer')" />
  <aside
    :class="[drawerClass, widthClass]"
    class="fixed inset-y-0 left-0 z-40 flex w-58 flex-col border-r border-lagoon-900 bg-lagoon-950 transition-transform md:sticky md:top-0 md:h-screen md:shrink-0"
  >
    <div :class="headerClass" class="flex items-center justify-between border-b border-lagoon-900 px-3 py-3.5">
      <span class="flex items-center gap-2">
        <SchoolEmblem class="size-8 shrink-0 text-gold-soft" />
        <span :class="collapsedHiddenClass" class="flex flex-col leading-tight">
          <span class="font-display text-base font-semibold text-cream">SRPHS</span>
          <span class="text-xs text-cream/50">MIS</span>
        </span>
      </span>
      <button
        type="button"
        :aria-label="collapseLabel"
        :title="collapseLabel"
        class="hidden rounded-md p-1.5 text-cream/80 hover:bg-lagoon-900 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 ring-offset-lagoon-950 md:inline-flex"
        @click="emit('toggle-collapse')"
      >
        <PanelLeftOpen v-if="isCollapsed" :size="18" aria-hidden="true" />
        <PanelLeftClose v-else :size="18" aria-hidden="true" />
      </button>
      <button
        ref="closeButton"
        type="button"
        aria-label="Close menu"
        class="rounded-md p-1.5 text-cream/80 hover:bg-lagoon-900 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 ring-offset-lagoon-950 md:hidden"
        @click="emit('close-drawer')"
      >
        <X :size="18" aria-hidden="true" />
      </button>
    </div>
    <nav aria-label="Main" class="scrollbar-on-dark flex-1 overflow-y-auto px-2 py-2">
      <template v-for="navRow in navRows" :key="navRow.key">
        <p
          v-if="navRow.kind === NAV_ROW_HEADING"
          :class="collapsedHiddenClass"
          class="px-2.5 pt-4 pb-1 text-xs uppercase tracking-wider text-cream/50"
        >
          {{ navRow.label }}
        </p>
        <router-link
          v-else
          :to="{ name: navRow.item.routeName }"
          :title="navRow.item.label"
          :class="isActiveItem(navRow.item) ? 'border-gold bg-lagoon-800 font-semibold text-cream' : 'border-transparent text-cream/80 hover:bg-lagoon-900'"
          class="mt-0.5 flex items-center gap-2.5 rounded-md border-l-3 px-2.5 py-2 text-sm focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 ring-offset-lagoon-950"
        >
          <component :is="navRow.item.icon" :size="18" aria-hidden="true" class="shrink-0" />
          <span :class="collapsedHiddenClass" class="truncate">{{ navRow.item.label }}</span>
        </router-link>
      </template>
    </nav>
    <div class="plaid h-2.5 shrink-0" aria-hidden="true" />
  </aside>
</template>
