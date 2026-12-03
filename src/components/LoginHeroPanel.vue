<script setup>
import campusPhotoUrl from '@/assets/campus.jpg'
import SchoolEmblem from '@/components/SchoolEmblem.vue'

defineProps({
  schoolName: { type: String, required: true },
})

const CAMPUS_PHOTO_ALT = 'San Roque Parish High School campus'
const ESTABLISHED_TEXT = 'Est. 1952 · Magsaysay, Misamis Oriental'
const VISION_TEXT =
  'San Roque Parish High School (SRPHS) is a Christ-Centered Diocesan-Based Educational Apostolate that envisions to produce Transfigured Individuals through 21st Century Holistic Formation.'
</script>

<template>
  <section class="relative flex h-56 flex-col justify-end overflow-hidden bg-lagoon-950 md:h-auto md:min-h-screen">
    <img :src="campusPhotoUrl" :alt="CAMPUS_PHOTO_ALT" class="absolute inset-0 h-full w-full object-cover print:hidden">
    <div class="absolute inset-0 bg-linear-to-t from-lagoon-950 via-lagoon-950/80 to-lagoon-950/30" aria-hidden="true" />
    <div class="relative px-6 pb-10 md:px-12 md:pb-16">
      <SchoolEmblem class="size-12 text-cream md:size-16" />
      <p class="mt-3 font-display text-2xl font-semibold text-cream md:text-4xl">{{ schoolName }}</p>
      <p class="mt-1 text-xs font-semibold uppercase tracking-widest text-gold-soft">{{ ESTABLISHED_TEXT }}</p>
      <p class="mt-4 hidden max-w-md font-display text-sm italic text-cream/80 md:block">{{ VISION_TEXT }}</p>
    </div>
    <div class="plaid absolute inset-x-0 bottom-6 h-3 md:bottom-0" aria-hidden="true" />
  </section>
</template>
