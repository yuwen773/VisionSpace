<template>
  <section class="uc-record vs-glass vs-glass-g2 vs-shadow-1" :aria-labelledby="headingId">
    <h2 :id="headingId" class="uc-record__title">{{ title }}</h2>
    <p v-if="lede" class="uc-record__lede">{{ lede }}</p>
    <slot />
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

/**
 * 用户中心各分区的外壳：标题 + 一句说明 + 内容。
 * 样式在 styles/user-center.css 里统一给出，这里只管结构与标题 id。
 */
const props = withDefaults(
  defineProps<{
    title: string
    lede?: string
  }>(),
  { lede: '' },
)

const headingId = computed(() => `uc-record-${props.title}`)
</script>
