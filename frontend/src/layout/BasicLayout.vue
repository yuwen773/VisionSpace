<template>
  <div id="basicLayout" :class="{ 'full-screen-layout': $route.meta.fullScreen }">
    <a
      v-if="$route.name !== 'UserCenter'"
      class="layout-skip-link"
      href="#main-content"
      @click.prevent="mainContent?.focus()"
    >
      跳到主要内容
    </a>

    <a-layout class="main-layout">
      <!-- 头部导航 -->
      <a-layout-header class="layout-header">
        <GlobalHeader />
      </a-layout-header>

      <!-- 主要内容区域 -->
      <a-layout>
        <main
          ref="mainContent"
          id="main-content"
          tabindex="-1"
          class="layout-content"
          :class="{ 'full-width-content': $route.meta.fullWidth || $route.meta.fullScreen }"
        >
          <div
            class="content-wrapper"
            :class="{ 'full-width-wrapper': $route.meta.fullWidth || $route.meta.fullScreen }"
          >
            <router-view v-slot="{ Component }">
              <transition name="page" mode="out-in">
                <component :is="Component" :key="$route.fullPath" />
              </transition>
            </router-view>
          </div>
        </main>
      </a-layout>

      <!-- 底部 -->
      <GlobalFooter v-if="$route.meta.showFooter" />
    </a-layout>

    <!-- 移动端底部导航（<768px 才显示） -->
    <GlobalBottomNav />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import GlobalHeader from '@/components/GlobalHeader.vue'
import GlobalFooter from '@/components/GlobalFooter.vue'
import GlobalBottomNav from '@/components/layout/GlobalBottomNav.vue'

const mainContent = ref<HTMLElement | null>(null)
</script>

<style lang="less" scoped>
#basicLayout {
  /*
   * 外壳尺寸契约：GlobalHeader 与 GlobalBottomNav 都从这里取，页面不需要写死像素。
   * --shell-header-offset 是吸顶导航实际占用的高度（条高 + 上外边距），
   * 固定定位元素（如首页进度线）用它对齐导航下沿。
   */
  --shell-header-bar-height: 60px;
  --shell-header-gap: 12px;
  --shell-header-inset: clamp(16px, 2.2vw, 32px);
  --shell-header-offset: calc(var(--shell-header-bar-height) + var(--shell-header-gap));
  /* 底部导航留出的空间；桌面为 0 */
  --shell-bottom-nav-space: 0px;

  min-height: 100vh;
  position: relative;
  background: var(--vs-canvas);
  // hidden 会生成滚动容器，令 .layout-header 的 sticky 失效；clip 只裁剪不产生滚动容器
  overflow-x: hidden;
  overflow-x: clip;
  width: 100%;
  padding-bottom: var(--shell-bottom-nav-space);

  &.full-screen-layout {
    height: 100vh;
    overflow: hidden;

    .main-layout {
      height: 100%;
    }

    // 内部 a-layout 也需要约束
    .ant-layout {
      flex: 1;
      min-height: 0;
    }

    .layout-content {
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
  }
}

/* ========== 跳到主要内容 ========== */
.layout-skip-link {
  position: fixed;
  top: 12px;
  left: 16px;
  z-index: 1200;
  transform: translateY(calc(-100% - 24px));
  display: inline-flex;
  align-items: center;
  min-height: var(--vs-touch-target);
  padding: 0 var(--vs-space-16);
  border-radius: var(--vs-radius-md);
  border: 1px solid var(--vs-rule);
  background: var(--vs-surface);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  text-decoration: none;
  box-shadow: var(--vs-shadow-s2);

  &:focus {
    transform: none;
    outline: var(--vs-focus-width) solid var(--vs-focus);
    outline-offset: var(--vs-focus-offset);
  }
}

/* ========== 主布局 ========== */
.main-layout {
  position: relative;
  z-index: 1;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: transparent;
}

/* ========== 头部 ========== */
/* 吸顶放在这一层：GlobalHeader 自身高度就是父容器高度，它的 sticky 无处可粘 */
.layout-header {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  background: transparent;
  padding: 0;
  line-height: normal;
  height: auto;
  flex-shrink: 0;
}

/* ========== 内容区域 ========== */
.layout-content {
  background: transparent;
  padding: var(--space-6);
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;

  &.full-width-content {
    padding: 0;
  }
}

.content-wrapper {
  max-width: var(--container-2xl);
  margin: 0 auto;
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;

  &.full-width-wrapper {
    max-width: none;
    margin: 0;
  }
}

/* ========== 页面切换动画 ========== */
.page-enter-active,
.page-leave-active {
  transition:
    opacity var(--vs-duration-state) var(--vs-ease-out),
    transform var(--vs-duration-state) var(--vs-ease-out);
}

.page-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

/* ========== 移动端外壳 ========== */
@media (max-width: 767px) {
  #basicLayout {
    --shell-header-bar-height: 54px;
    --shell-header-gap: 8px;
    --shell-header-inset: 12px;
    --shell-bottom-nav-space: calc(84px + env(safe-area-inset-bottom, 0px));
  }

  .layout-content {
    padding: var(--space-4);
    /* 底部导航之上的呼吸空间 */
    padding-bottom: calc(var(--vs-space-16) + var(--shell-bottom-nav-space));
  }

  .layout-content.full-width-content {
    padding: 0 0 var(--shell-bottom-nav-space);
  }
}

@media (prefers-reduced-motion: reduce) {
  .page-enter-from,
  .page-leave-to {
    transform: none;
  }
}
</style>
