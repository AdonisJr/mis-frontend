<script setup>
import { computed } from 'vue'
import DashboardWelcomeBanner from '@/components/DashboardWelcomeBanner.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useAuthStore } from '@/stores/authStore.js'
import { buildWelcomeGreeting, formatBannerDate } from '@/utils/dashboardDisplay.js'

const authStore = useAuthStore()

const bannerDate = new Date()
const welcomeGreeting = computed(() => buildWelcomeGreeting(authStore.user?.name ?? '', bannerDate))
const bannerDateLabel = formatBannerDate(bannerDate)
</script>

<template>
  <div class="space-y-4">
    <DashboardWelcomeBanner :greeting="welcomeGreeting" :date-label="bannerDateLabel" />
    <EmptyState />
  </div>
</template>
