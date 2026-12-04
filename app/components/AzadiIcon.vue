<script setup lang="ts">
// Azadi Tower, Tehran, as a 24px line icon. Same grid and stroke as the
// Hugeicons set (round caps and joins, currentColor), so it sits in for a pin.
withDefaults(defineProps<{ size?: number, strokeWidth?: number }>(), {
  size: 24,
  strokeWidth: 1.5,
})
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <!-- crown: the slightly peaked top block -->
    <path d="M7.5 4.6 9.75 3.5 12 3.9 14.25 3.5 16.5 4.6" />
    <!-- outer legs: straight under the crown, then sweeping wide to the ground -->
    <path d="M7.5 4.6V7c0 5.5-2 10-5.5 13.5" />
    <path d="M16.5 4.6V7c0 5.5 2 10 5.5 13.5" />
    <!-- one pointed arch. Fewer, wider-spaced lines than the real facade so
         it still reads at 16px, where lines closer than ~2 units blur together -->
    <path d="M8.8 20.5C9.2 15.5 9.7 11.4 12 8.2c2.3 3.2 2.8 7.3 3.2 12.3" />
    <!-- ground -->
    <path d="M1 20.5h22" />
  </svg>
</template>
