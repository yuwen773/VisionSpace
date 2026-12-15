<template>
  <div class="auth-page" :class="{ 'is-light': isLight }">
    <!-- 预渲染静态液态光学光带：不承载文字、不循环、不参与命中测试 -->
    <div class="auth-art" aria-hidden="true">
      <img
        :src="ribbonAsset.src"
        alt=""
        :width="ribbonAsset.width"
        :height="ribbonAsset.height"
        fetchpriority="high"
        decoding="async"
      />
    </div>

    <!-- 统一美学品牌氛围卡：与首页同源的 4 张本地 WebP 静态资产，不冒充站内作品 -->
    <div v-if="showBrandPlates" class="auth-deco" aria-hidden="true">
      <figure
        v-for="(card, index) in AUTH_BRAND_PLATES"
        :key="card.id"
        class="auth-deco__card"
        :class="`auth-deco__card--${index + 1}`"
      >
        <img
          :src="card.src"
          alt=""
          :width="card.width"
          :height="card.height"
          fetchpriority="low"
          decoding="async"
        />
      </figure>
    </div>

    <main class="auth-main">
      <router-link to="/" class="auth-brand vs-focus-ring" aria-label="VisionSpace 首页">
        <img src="@/assets/logo.svg" alt="" class="auth-brand__logo" width="44" height="44" />
        <span class="auth-brand__wordmark">VisionSpace</span>
      </router-link>
      <p class="auth-tagline">创意与创作的智能视觉空间</p>

      <section class="auth-card vs-glass vs-glass-g3 vs-shadow-3" aria-labelledby="auth-title">
        <!-- G3 承载整张表单文字：内容垫实体 plate 保证最差底图下仍达对比度，玻璃只作外框 -->
        <div class="vs-solid-plate auth-card__plate">
          <h1 id="auth-title" class="vs-visually-hidden">{{ title }}</h1>

          <!-- 全页唯一的注册入口：分段导航。页脚不再重复放注册链接 -->
          <nav class="auth-tabs" aria-label="登录或注册">
            <router-link
              to="/user/login"
              class="auth-tab vs-focus-ring"
              :class="{ 'is-active': active === 'login' }"
              :aria-current="active === 'login' ? 'page' : undefined"
            >
              登录
            </router-link>
            <router-link
              to="/user/register"
              class="auth-tab vs-focus-ring"
              :class="{ 'is-active': active === 'register' }"
              :aria-current="active === 'register' ? 'page' : undefined"
            >
              注册
            </router-link>
          </nav>

          <div class="auth-slot">
            <slot />
          </div>
        </div>
      </section>

      <p class="auth-foot">&copy; 2026 VisionSpace</p>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useTheme } from '@/composables/useTheme'
import { AUTH_BRAND_PLATES, DS3_OPTICAL_RIBBON } from '@/assets/ds3/brandMedia'

const props = defineProps<{ active: 'login' | 'register' }>()

const { currentTheme } = useTheme()
const isLight = computed(() => currentTheme.value === 'pop')
const ribbonAsset = computed(() =>
  isLight.value ? DS3_OPTICAL_RIBBON.light : DS3_OPTICAL_RIBBON.dark,
)

const title = computed(() => (props.active === 'login' ? '登录 VisionSpace' : '注册 VisionSpace'))

const showBrandPlates = ref(false)
let desktopViewport: MediaQueryList | undefined
const updateBrandPlateVisibility = () => {
  showBrandPlates.value = desktopViewport?.matches ?? false
}

onMounted(() => {
  desktopViewport = window.matchMedia('(min-width: 1280px)')
  updateBrandPlateVisibility()
  desktopViewport.addEventListener('change', updateBrandPlateVisibility)
})

onUnmounted(() => desktopViewport?.removeEventListener('change', updateBrandPlateVisibility))
</script>

<style scoped>
.auth-page {
  position: relative;
  display: flex;
  min-height: 100dvh;
  overflow: hidden;
  background: var(--vs-canvas);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  isolation: isolate;
}

/* ========== 预渲染光学光带背景 ========== */
.auth-art {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.auth-art img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.auth-page:not(.is-light) .auth-art img {
  opacity: 0.88;
}

.auth-deco {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.auth-deco__card {
  position: absolute;
  width: clamp(164px, 14.5vw, 212px);
  margin: 0;
  overflow: hidden;
  border: 1.5px solid rgba(255, 255, 255, 0.78);
  border-radius: 22px;
  background: var(--vs-raised);
  box-shadow:
    0 24px 56px -8px rgba(88, 60, 165, 0.18),
    0 8px 20px -4px rgba(30, 26, 70, 0.08);
  transform: translateZ(0) rotate(var(--card-rotate, 0deg));
}

.auth-page:not(.is-light) .auth-deco__card {
  border-color: rgba(255, 255, 255, 0.16);
  box-shadow:
    0 28px 64px -8px rgba(0, 0, 0, 0.54),
    0 0 24px -8px rgba(139, 92, 246, 0.18);
}

.auth-deco__card img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.auth-deco__card--1 {
  top: 13%;
  left: 11%;
  aspect-ratio: 3 / 4;
  --card-rotate: -10deg;
}

.auth-deco__card--2 {
  top: 41%;
  left: 4.5%;
  width: clamp(184px, 17vw, 248px);
  aspect-ratio: 4 / 5;
  --card-rotate: 7deg;
}

.auth-deco__card--3 {
  top: 13%;
  right: 8.5%;
  width: clamp(180px, 16.5vw, 240px);
  aspect-ratio: 4 / 5;
  --card-rotate: 9deg;
}

.auth-deco__card--4 {
  top: 47%;
  right: 6%;
  width: clamp(150px, 13vw, 192px);
  aspect-ratio: 1 / 1;
  --card-rotate: -7deg;
}

/* ========== 主内容 ========== */
.auth-main {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-12);
  width: 100%;
  padding: clamp(28px, 5vh, 56px) var(--vs-space-20);
}

.auth-brand {
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-12);
  border-radius: var(--vs-radius-md);
  color: var(--vs-ink);
  text-decoration: none;
}

.auth-brand__logo {
  width: 44px;
  height: 44px;
  border-radius: var(--vs-radius-md);
}

.auth-brand__wordmark {
  font-size: clamp(24px, 2.2vw, 30px);
  line-height: 1.2;
  font-weight: var(--vs-weight-semibold);
  letter-spacing: -0.015em;
}

.auth-tagline {
  margin: 0 0 var(--vs-space-12);
  color: var(--vs-ink-muted);
  font-size: clamp(15px, 1.2vw, 17px);
  line-height: 1.4;
  text-align: center;
}

.auth-card {
  width: 100%;
  max-width: 460px;
  border-radius: var(--vs-radius-brand);
}

.auth-card__plate {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-24);
  height: 100%;
  padding: var(--vs-space-32) 36px 36px;
  border-radius: inherit;
}

.auth-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--vs-space-4);
  padding: var(--vs-space-4);
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-input-bg);
  box-shadow: var(--vs-input-shadow);
}

.auth-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 44px;
  border-radius: var(--vs-radius-pill);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  font-weight: var(--vs-weight-medium);
  text-decoration: none;
  transition:
    background var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    box-shadow var(--vs-duration-state) var(--vs-ease-out);
}

.auth-tab:hover {
  color: var(--vs-ink);
}

.auth-tab.is-active {
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  font-weight: var(--vs-weight-semibold);
  box-shadow: var(--vs-chip-selected-shadow);
}

.auth-slot {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-16);
}

.auth-foot {
  margin: var(--vs-space-12) 0 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

/* ========== 响应式 ========== */
/* 装饰图只在两侧留得出空位的宽度出现；更窄时表单优先 */
@media (max-width: 767px) {
  .auth-main {
    justify-content: flex-start;
    /* 内容放得下就居中，放不下（矮屏、软键盘）退回顶部对齐 */
    justify-content: safe center;
    padding: var(--vs-space-32) var(--vs-space-16) var(--vs-space-24);
  }

  .auth-card {
    border-radius: var(--vs-radius-xl);
  }

  .auth-card__plate {
    padding: var(--vs-space-24) var(--vs-space-20);
  }

  .auth-brand__logo {
    width: 40px;
    height: 40px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .auth-tab {
    transition: none;
  }
}
</style>
