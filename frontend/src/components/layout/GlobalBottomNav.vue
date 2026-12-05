<template>
  <nav class="bottom-nav vs-glass vs-glass-g2 vs-shadow-2" aria-label="移动端主导航">
    <router-link
      v-for="item in items"
      :key="item.to + item.label"
      :to="item.to"
      class="bottom-nav__item vs-focus-ring"
      :class="{ 'is-active': item.active }"
      :aria-current="item.active ? 'page' : undefined"
    >
      <span class="bottom-nav__icon"
        ><component :is="item.icon" :size="20" aria-hidden="true"
      /></span>
      <span class="bottom-nav__label">{{ item.label }}</span>
    </router-link>
  </nav>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import type { Component } from 'vue'
import { useRoute } from 'vue-router'
import { Compass, Folder, Sparkles, User } from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/userLogin.ts'

/**
 * 移动端底部导航（<768px）。
 *
 * DESIGN.md：探索、空间、SpaceMind、我的，首页通过品牌入口返回。
 * 未登录时"空间"与"我的"指向登录页——导航只列真实可用的入口。
 */
const route = useRoute()
const loginUserStore = useLoginUserStore()

const isLoggedIn = computed(() => Boolean(loginUserStore.loginUser.id))

interface BottomNavItem {
  to: string
  label: string
  icon: Component
  active: boolean
}

const items = computed<BottomNavItem[]>(() => {
  const path = route.path
  const spaceTarget = isLoggedIn.value ? '/my_space' : '/user/login'
  const meTarget = isLoggedIn.value ? '/user/center' : '/user/login'

  return [
    {
      to: '/explore',
      label: '探索',
      icon: Compass,
      active: path.startsWith('/explore'),
    },
    {
      to: spaceTarget,
      label: '空间',
      icon: Folder,
      active: isLoggedIn.value && (path.startsWith('/my_space') || path.startsWith('/space')),
    },
    {
      to: '/agent',
      label: 'SpaceMind',
      icon: Sparkles,
      active: path.startsWith('/agent'),
    },
    {
      to: meTarget,
      label: '我的',
      icon: User,
      active: isLoggedIn.value && (path.startsWith('/user/center') || path.startsWith('/user/')),
    },
  ]
})
</script>

<style lang="less" scoped>
.bottom-nav {
  position: fixed;
  left: 12px;
  right: 12px;
  bottom: calc(12px + env(safe-area-inset-bottom, 0px));
  z-index: var(--z-fixed, 1030);
  display: flex;
  align-items: stretch;
  justify-content: space-around;
  height: 60px;
  padding: 5px;
  border-radius: var(--vs-radius-xl);
}

.bottom-nav__item {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-width: var(--vs-touch-target);
  min-height: var(--vs-touch-target);
  border-radius: var(--vs-radius-pill);
  color: var(--vs-ink-muted);
  text-decoration: none;
  transition:
    background var(--vs-duration-state) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);

  &:active {
    background: var(--vs-raised);
  }

  &.is-active {
    background: var(--vs-chip-selected-bg);
    color: var(--vs-chip-selected-ink);
    box-shadow: var(--vs-chip-selected-shadow);
  }
}

.bottom-nav__icon {
  display: flex;
  align-items: center;
  justify-content: center;
}

.bottom-nav__label {
  font-size: var(--vs-text-caption);
  line-height: 1;
  font-weight: var(--vs-weight-medium);
}

/* 桌面使用顶部导航，底部导航只在 <768 出现 */
@media (min-width: 768px) {
  .bottom-nav {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .bottom-nav__item {
    transition-duration: 1ms;
  }
}
</style>
