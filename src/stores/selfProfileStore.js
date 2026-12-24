import { defineStore } from 'pinia'
import { fetchMyProfile } from '@/services/meService.js'
import { HTTP_UNAUTHORIZED } from '@/services/http.js'
import { useAuthStore } from '@/stores/authStore.js'

export const PROFILE_SESSION_ENDED = 'session-ended'

export const useSelfProfileStore = defineStore('selfProfile', {
  state: () => ({
    profile: null,
    profileVersion: 0,
  }),

  getters: {
    isDepartmentHead: (state) => state.profile?.is_department_head === true,
  },

  actions: {
    // silent: a login without an HR record (or an admin) must not see a toast on every page
    async loadProfile() {
      this.profileVersion += 1
      const requestVersion = this.profileVersion
      try {
        const profileResponse = await fetchMyProfile({ skipAuthHandling: true })
        // a newer load, replace or logout already decided the value; this response is stale
        if (requestVersion !== this.profileVersion) return null
        this.profile = profileResponse?.profile ?? null
        return null
      } catch (error) {
        if (requestVersion !== this.profileVersion) return null
        this.profile = null
        // skipAuthHandling also skips the 401 path of http.js, so a rejected token ends the session here
        if (error.response?.status !== HTTP_UNAUTHORIZED) return null
        useAuthStore().clearSession()
        return PROFILE_SESSION_ENDED
      }
    },

    replaceProfile(profile) {
      if (!profile || typeof profile !== 'object') return
      this.profileVersion += 1
      this.profile = profile
    },

    clearProfile() {
      this.profileVersion += 1
      this.profile = null
    },
  },
})
