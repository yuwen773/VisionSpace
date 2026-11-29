<script setup lang="ts">
/**
 * 玻璃表面容器（materials.md G0–G3）。
 *
 * 只负责材质与几何，不承载业务语义。默认 G1；`plate` 为内容垫一层实体底色，
 * 这是 G3 上确实需要文字时的唯一合规做法（先按真实底图验证对比度，
 * 或者直接用 plate / 回退 G2）。
 */
import { computed } from 'vue'

export type VsGlassLevel = 'g0' | 'g1' | 'g2' | 'g3'

const props = withDefaults(
  defineProps<{
    level?: VsGlassLevel
    /** 强制实体化：未支持 backdrop-filter、低性能设备或高对比底图时使用 */
    solid?: boolean
    /** 为插槽内容垫一层实体底色（G3 承载文字的合规做法） */
    plate?: boolean
    /** 语义标签，默认 div；导航条用 header、侧栏用 aside 等 */
    as?: string
    radius?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'brand' | 'pill'
    shadow?: 0 | 1 | 2 | 3
  }>(),
  { level: 'g1', solid: false, plate: false, as: 'div', radius: 'lg', shadow: 1 },
)

const classes = computed(() => [
  'vs-glass',
  `vs-glass-${props.level}`,
  `vs-shadow-${props.shadow}`,
  props.solid && 'vs-glass--solid',
])
</script>

<template>
  <component :is="as" :class="classes" :style="{ borderRadius: `var(--vs-radius-${radius})` }">
    <div v-if="plate" class="vs-solid-plate vs-glass__plate">
      <slot />
    </div>
    <slot v-else />
  </component>
</template>

<style scoped>
.vs-glass__plate {
  border-radius: inherit;
  padding: inherit;
}
</style>
