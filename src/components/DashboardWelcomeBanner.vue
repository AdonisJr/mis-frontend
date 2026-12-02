<script setup>
import campusPhotoUrl from '@/assets/campus.jpg'

defineProps({
  greeting: { type: String, required: true },
  dateLabel: { type: String, required: true },
})

const CAMPUS_PHOTO_ALT = 'San Roque Parish High School campus'
</script>

<template>
  <section class="relative overflow-hidden rounded-lg bg-lagoon-900">
    <img :src="campusPhotoUrl" :alt="CAMPUS_PHOTO_ALT" class="absolute inset-y-0 right-0 h-full w-1/2 object-cover opacity-20 print:hidden">
    <div class="relative px-6 pt-6 pb-8">
      <h2 class="font-display text-2xl font-semibold text-cream">{{ greeting }}</h2>
      <p class="mt-1 text-sm text-cream/80">{{ dateLabel }}</p>
    </div>
    <div class="plaid absolute inset-x-0 bottom-0 h-2" aria-hidden="true" />
  </section>
</template>
