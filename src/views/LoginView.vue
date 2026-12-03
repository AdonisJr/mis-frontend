<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { CircleAlert, Eye, EyeOff, LoaderCircle } from '@lucide/vue'
import LoginHeroPanel from '@/components/LoginHeroPanel.vue'
import { useAuthStore } from '@/stores/authStore.js'
import { ROOT_ROUTE_NAME } from '@/routeNames.js'
import { buildStatementSchoolName } from '@/utils/assessmentDisplay.js'

const REQUIRED_FIELDS_MESSAGE = 'Enter your email and password.'
const LOGIN_FAILED_MESSAGE = 'Login failed. Please try again.'
const LOGIN_SUCCESS_MESSAGE = 'Logged in.'
const EYEBROW_TEXT = 'Staff portal'
const HEADING_TEXT = 'Welcome back'
const SUBLINE_TEXT = 'Sign in to the school management system.'
const APP_PROMPT_TEXT = 'Parent or student?'
const APP_LINK_TEXT = 'Use the SRPHS mobile app.'
const SHOW_PASSWORD_LABEL = 'Show password'
const HIDE_PASSWORD_LABEL = 'Hide password'
const FIELD_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const FOCUS_CLASS = 'focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const schoolName = buildStatementSchoolName(import.meta.env.VITE_SCHOOL_NAME)
const schoolSiteUrl = (import.meta.env.VITE_SCHOOL_SITE_URL ?? '').trim()

const email = ref('')
const password = ref('')
const isSubmitting = ref(false)
const isPasswordVisible = ref(false)
const loginErrorMessage = ref('')

const authStore = useAuthStore()
const router = useRouter()
const toast = useToast()

function togglePasswordVisibility() {
  isPasswordVisible.value = !isPasswordVisible.value
}

async function submitLogin() {
  if (isSubmitting.value) return
  loginErrorMessage.value = ''
  if (!email.value.trim() || !password.value) {
    toast.error(REQUIRED_FIELDS_MESSAGE)
    loginErrorMessage.value = REQUIRED_FIELDS_MESSAGE
    return
  }
  isSubmitting.value = true
  try {
    await authStore.login({ email: email.value.trim(), password: password.value })
    toast.success(LOGIN_SUCCESS_MESSAGE)
    router.push({ name: ROOT_ROUTE_NAME })
  } catch (error) {
    const failureMessage = error.response?.data?.message ?? error.message ?? LOGIN_FAILED_MESSAGE
    toast.error(failureMessage)
    loginErrorMessage.value = failureMessage
    password.value = ''
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-page text-ink md:grid md:grid-cols-2">
    <LoginHeroPanel :school-name="schoolName" />
    <main class="relative -mt-6 flex justify-center rounded-t-lg bg-page px-4 py-10 md:mt-0 md:min-h-screen md:items-center md:rounded-none md:px-12">
      <div class="w-full max-w-sm">
        <p class="text-xs font-semibold uppercase tracking-widest text-accent">{{ EYEBROW_TEXT }}</p>
        <h1 class="mt-2 font-display text-3xl font-semibold text-ink">{{ HEADING_TEXT }}</h1>
        <p class="mt-1 text-sm text-ink-muted">{{ SUBLINE_TEXT }}</p>
        <div
          v-if="loginErrorMessage"
          role="alert"
          class="mt-6 flex items-start gap-2 rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
        >
          <CircleAlert :size="16" aria-hidden="true" class="mt-0.5 shrink-0" />
          <span>{{ loginErrorMessage }}</span>
        </div>
        <form class="mt-6 space-y-4" @submit.prevent="submitLogin">
          <div>
            <label for="login-email" class="mb-1 block text-sm font-semibold text-ink">Email</label>
            <input
              id="login-email"
              v-model="email"
              type="email"
              autocomplete="username"
              :class="FIELD_CLASS"
              :disabled="isSubmitting"
            />
          </div>
          <div>
            <label for="login-password" class="mb-1 block text-sm font-semibold text-ink">Password</label>
            <div class="relative">
              <input
                id="login-password"
                v-model="password"
                :type="isPasswordVisible ? 'text' : 'password'"
                autocomplete="current-password"
                :class="[FIELD_CLASS, 'pr-10']"
                :disabled="isSubmitting"
              />
              <button
                type="button"
                :aria-label="isPasswordVisible ? HIDE_PASSWORD_LABEL : SHOW_PASSWORD_LABEL"
                :aria-pressed="isPasswordVisible"
                :disabled="isSubmitting"
                :class="[FOCUS_CLASS, 'absolute inset-y-0 right-0 flex items-center rounded-md px-3 text-ink-muted hover:text-ink']"
                @click="togglePasswordVisibility"
              >
                <EyeOff v-if="isPasswordVisible" :size="16" aria-hidden="true" />
                <Eye v-else :size="16" aria-hidden="true" />
              </button>
            </div>
          </div>
          <button
            type="submit"
            class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="isSubmitting"
          >
            <LoaderCircle v-if="isSubmitting" :size="16" class="animate-spin" aria-hidden="true" />
            {{ isSubmitting ? 'Signing in…' : 'Sign in' }}
          </button>
        </form>
        <p class="mt-8 text-sm text-ink-muted">
          <template v-if="schoolSiteUrl">
            {{ APP_PROMPT_TEXT }}
            <a :href="schoolSiteUrl" :class="[FOCUS_CLASS, 'rounded-md font-semibold text-accent underline']">{{ APP_LINK_TEXT }}</a>
          </template>
          <template v-else>{{ APP_PROMPT_TEXT }} {{ APP_LINK_TEXT }}</template>
        </p>
      </div>
    </main>
  </div>
</template>
