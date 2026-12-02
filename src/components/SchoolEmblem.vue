<script setup>
import { useId } from 'vue'

// placeholder for the official SRPHS seal — stylised emblem ported from srphs-website seal.tsx, swap for the real logo file when the school provides it
const topArcId = useId()
const bottomArcId = useId()
</script>

<template>
  <svg viewBox="0 0 120 120" role="img" aria-label="SRPHS emblem">
    <defs>
      <path :id="topArcId" d="M 20 60 A 40 40 0 0 1 100 60" />
      <path :id="bottomArcId" d="M 16 60 A 44 44 0 0 0 104 60" />
    </defs>
    <circle cx="60" cy="60" r="58" fill="currentColor" opacity="0.08" />
    <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" stroke-width="2" />
    <circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" stroke-width="1.2" />
    <text font-size="8.5" font-weight="700" letter-spacing="2.2" fill="currentColor">
      <textPath :href="`#${topArcId}`" startOffset="50%" text-anchor="middle">SAN ROQUE PARISH</textPath>
    </text>
    <text font-size="8" font-weight="700" letter-spacing="2.6" fill="currentColor">
      <textPath :href="`#${bottomArcId}`" startOffset="50%" text-anchor="middle">HIGH SCHOOL · 1952</textPath>
    </text>
    <!-- cross over an open book -->
    <path d="M60 36 v30 M50 46 h20" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" />
    <path
      d="M40 72 q10 -6 20 0 q10 -6 20 0 v10 q-10 -6 -20 0 q-10 -6 -20 0 z"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linejoin="round"
    />
    <path d="M60 72 v10" stroke="currentColor" stroke-width="1.6" />
  </svg>
</template>
