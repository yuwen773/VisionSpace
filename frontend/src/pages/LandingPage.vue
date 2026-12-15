<template>
  <div id="landingPage" class="landing" :class="{ 'is-light': isLight }">
    <section class="landing-hero" aria-labelledby="landing-title">
      <!-- 预渲染静态液态光学光带：向上延伸至顶栏之下，透过悬浮 G1 玻璃导航折射 -->
      <div class="landing-ribbon" aria-hidden="true">
        <img
          :src="ribbonAsset.src"
          alt=""
          :width="ribbonAsset.width"
          :height="ribbonAsset.height"
          fetchpriority="high"
          decoding="async"
        />
      </div>

      <!-- 统一色调的品牌氛围卡：本地 WebP 静态资产，不冒充站内作品、不参与命中测试 -->
      <div class="landing-plates" aria-hidden="true">
        <figure
          v-for="(plate, index) in LANDING_BRAND_PLATES"
          :key="plate.id"
          class="landing-plate"
          :class="`landing-plate--${index + 1}`"
        >
          <img
            :src="plate.src"
            alt=""
            :width="plate.width"
            :height="plate.height"
            decoding="async"
          />
        </figure>
      </div>

      <div class="landing-center">
        <!-- 写在一行：Vue 模板压缩会吃掉跨行空格，读屏会把三个词粘在一起 -->
        <h1 id="landing-title" class="landing-title">
          发现 <span class="landing-title__dot" aria-hidden="true">·</span> 收藏
          <span class="landing-title__dot" aria-hidden="true">·</span>
          <span class="landing-title__accent">创造</span>
        </h1>
        <p class="landing-sub">面向创意与创作的智能视觉空间</p>

        <form
          class="landing-search vs-glass vs-glass-g1 vs-shadow-2"
          role="search"
          @submit.prevent="submitSearch"
        >
          <Search class="landing-search__icon" :size="18" aria-hidden="true" />
          <label class="vs-visually-hidden" for="landing-search">搜索灵感、图片或主题</label>
          <input
            id="landing-search"
            v-model="searchText"
            type="search"
            class="landing-search__input"
            placeholder="搜索灵感、图片或主题..."
            maxlength="60"
            autocomplete="off"
          />
          <button type="submit" class="landing-search__submit vs-focus-ring" aria-label="搜索作品">
            <ArrowRight :size="17" aria-hidden="true" />
          </button>
        </form>

        <nav class="landing-pills" aria-label="快速入口">
          <router-link to="/explore" class="landing-pill vs-focus-ring">
            <Sparkles :size="16" aria-hidden="true" />
            <span>灵感发现</span>
          </router-link>
          <router-link to="/add_picture" class="landing-pill vs-focus-ring">
            <Wand2 :size="16" aria-hidden="true" />
            <span>AI 创作</span>
          </router-link>
          <router-link to="/my_space" class="landing-pill vs-focus-ring">
            <LayoutGrid :size="16" aria-hidden="true" />
            <span>我的空间</span>
          </router-link>
        </nav>
      </div>

      <div class="landing-promo vs-glass vs-glass-g3 vs-shadow-2">
        <div class="landing-promo__body vs-solid-plate">
          <span class="landing-promo__icon" aria-hidden="true">
            <Sparkles :size="18" />
          </span>
          <div class="landing-promo__copy">
            <p class="landing-promo__title">体验 SpaceMind</p>
            <p class="landing-promo__sub">用 AI 理解、探索与生成图像</p>
          </div>
        </div>
        <router-link to="/agent" class="landing-promo__cta vs-focus-ring">
          <span>立即体验</span>
          <ArrowRight :size="16" aria-hidden="true" />
        </router-link>
      </div>
    </section>

    <GlobalFooter />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRight, LayoutGrid, Search, Sparkles, Wand2 } from 'lucide-vue-next'
import GlobalFooter from '@/components/GlobalFooter.vue'
import { useTheme } from '@/composables/useTheme'
import { DS3_OPTICAL_RIBBON, LANDING_BRAND_PLATES } from '@/assets/ds3/brandMedia'

const router = useRouter()
const { currentTheme, applyTheme } = useTheme()

/* 两套主题共用一套版式，只切换光学光带与语义令牌 */
const isLight = computed(() => currentTheme.value === 'pop')
const ribbonAsset = computed(() =>
  isLight.value ? DS3_OPTICAL_RIBBON.light : DS3_OPTICAL_RIBBON.dark,
)

const searchText = ref('')

/** 搜索是首页唯一主行动：交给探索页的真实检索，不另做一套 */
const submitSearch = () => {
  const q = searchText.value.trim()
  void router.push({ path: '/explore', query: q ? { q } : {} })
}

onMounted(() => {
  // 没手动选过主题的访客，落地页以深空极光开场；选过就尊重其选择
  if (!localStorage.getItem('ycloud-theme')) {
    applyTheme('aurora', false)
  }
})
</script>

<style scoped lang="less">
/* ===================================================================
   首页（VDS-35）：单屏品牌页
   主张 + 一个搜索主行动 + 三个真实入口 + SpaceMind 体验卡
   =================================================================== */

.landing {
  position: relative;
  /* 向上延伸到吸顶导航之下，让高清液态光学光带自然透过顶部悬浮 G1 玻璃导航 */
  margin-top: calc(var(--shell-header-offset, 72px) * -1);
  min-height: 100svh;
  background-color: var(--vs-canvas);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  isolation: isolate;
}

/* ---------- 预渲染光学光带背景层 ---------- */

.landing-ribbon {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  -webkit-mask-image: linear-gradient(
    to bottom,
    #000 0%,
    #000 84%,
    rgba(0, 0, 0, 0.45) 95%,
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    #000 0%,
    #000 84%,
    rgba(0, 0, 0, 0.45) 95%,
    transparent 100%
  );
}

.landing-ribbon img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.landing:not(.is-light) .landing-ribbon img {
  opacity: 0.86;
}

/* ---------- 首屏 ---------- */

.landing-hero {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 100svh;
  padding: calc(var(--shell-header-offset, 72px) + clamp(24px, 4.5vh, 48px)) var(--vs-space-24)
    clamp(28px, 5vh, 48px);
}

.landing-center {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 680px;
  margin: auto 0;
  text-align: center;
}

.landing-title {
  margin: 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-display);
  line-height: var(--vs-leading-display);
  font-weight: 700;
  letter-spacing: -0.015em;
}

.landing-title__dot {
  margin: 0 0.24em;
  color: var(--vs-ink-muted);
  font-weight: var(--vs-weight-regular);
}

.landing-title__accent {
  background-image: linear-gradient(118deg, #7c3aed 0%, #a855f7 54%, #6366f1 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.landing:not(.is-light) .landing-title__accent {
  background-image: linear-gradient(118deg, #c4b5fd 0%, #a78bfa 54%, #818cf8 100%);
}

.landing-sub {
  margin: var(--vs-space-16) 0 0;
  color: var(--vs-ink-muted);
  font-size: 18px;
  line-height: 28px;
}

/* ---------- 搜索：唯一主行动 ---------- */

.landing-search {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  width: 100%;
  height: 60px;
  margin-top: clamp(28px, 4.5vh, 40px);
  padding: 0 10px 0 24px;
  border-radius: var(--vs-radius-pill);
  transition:
    border-color var(--vs-duration-state) var(--vs-ease-out),
    box-shadow var(--vs-duration-state) var(--vs-ease-out);
}

.landing-search:focus-within {
  border-color: color-mix(in oklab, var(--vs-accent) 55%, transparent);
  box-shadow:
    inset 0 1px 1px var(--vs-edge-highlight),
    var(--vs-shadow-s2),
    0 0 0 3px var(--vs-focus-halo);
}

.landing-search__icon {
  flex: none;
  width: 20px;
  height: 20px;
  color: var(--vs-ink-muted);
}

.landing-search__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: none;
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-body-large);
  line-height: var(--vs-leading-body-large);
}

.landing-search__input::placeholder {
  color: var(--vs-ink-placeholder);
}

.landing-search__input::-webkit-search-cancel-button {
  display: none;
}

.landing-search__submit {
  display: grid;
  flex: none;
  place-items: center;
  width: 42px;
  height: 42px;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  box-shadow: var(--vs-chip-selected-shadow);
  cursor: pointer;
  transition:
    background var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.landing-search__submit:hover {
  background: var(--vs-cta-bg);
  color: var(--vs-ink-on-accent);
}

.landing-search__submit:active {
  transform: translateY(1px);
}

/* ---------- 快速入口：只列真实可达的三条 ---------- */

.landing-pills {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--vs-space-12);
  margin-top: var(--vs-space-24);
}

.landing-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-8);
  min-height: 40px;
  padding: 0 20px;
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  box-shadow: var(--vs-chip-shadow);
  color: var(--vs-ink);
  font-size: 14px;
  line-height: 20px;
  font-weight: var(--vs-weight-medium);
  text-decoration: none;
  transition:
    background var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.landing-pill:hover {
  border-color: color-mix(in oklab, var(--vs-accent) 30%, transparent);
  background: var(--vs-chip-bg-hover);
  transform: translateY(-0.5px);
}

.landing-pill svg {
  color: var(--vs-accent);
}

.landing-pill:hover svg {
  color: var(--vs-accent-hover);
}

/* ---------- SpaceMind 体验卡（G3 液态玻璃胶囊，对齐 01-landing） ---------- */

.landing-promo {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vs-space-24);
  width: min(580px, 100%);
  margin-top: clamp(28px, 5vh, 48px);
  padding: 16px 20px;
  border-radius: 26px;
}

.landing-promo__body {
  display: flex;
  align-items: center;
  gap: var(--vs-space-16);
  min-width: 0;
  /* G3 容器内文字垫实体 plate，保证任意底图下标题/副文对比度达标 */
  border-radius: var(--vs-radius-lg);
  padding: var(--vs-space-12) var(--vs-space-16);
}

.landing-promo__icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background-image: linear-gradient(140deg, #ede9fe 0%, #e0e7ff 55%, #fce7f3 100%);
  color: #6d28d9;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.landing:not(.is-light) .landing-promo__icon {
  background-image: linear-gradient(140deg, rgba(109, 40, 217, 0.45), rgba(79, 70, 229, 0.3));
  color: #ddd6fe;
}

.landing-promo__copy {
  min-width: 0;
}

.landing-promo__title {
  margin: 0;
  color: var(--vs-ink);
  font-size: 18px;
  line-height: 26px;
  font-weight: var(--vs-weight-semibold);
}

.landing-promo__sub {
  margin: 2px 0 0;
  color: var(--vs-ink-muted);
  font-size: 15px;
  line-height: 22px;
}

.landing-promo__cta {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: var(--vs-space-8);
  min-height: 44px;
  padding: 0 24px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-cta-bg);
  box-shadow: var(--vs-cta-shadow);
  color: var(--vs-ink-on-accent);
  font-size: 15px;
  line-height: 22px;
  font-weight: var(--vs-weight-medium);
  text-decoration: none;
  transition:
    background var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.landing-promo__cta:hover {
  background: var(--vs-cta-bg-hover);
  color: var(--vs-ink-on-accent);
  transform: translateY(-0.5px);
}

.landing-promo__cta:active {
  transform: translateY(1px);
}

/* ---------- 装饰作品卡：桌面环绕，窄屏改为一排 ---------- */

.landing-plates {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}

.landing-plate {
  position: absolute;
  margin: 0;
  padding: 0;
  overflow: hidden;
  border: 1.5px solid rgba(255, 255, 255, 0.78);
  border-radius: 22px;
  background-color: var(--vs-raised);
  box-shadow:
    0 24px 56px -8px rgba(88, 60, 165, 0.18),
    0 8px 20px -4px rgba(30, 26, 70, 0.08);
  /* 提升为独立合成层：滚动时不再重新栅格化旋转+阴影 */
  transform: translateZ(0) rotate(var(--plate-rotate, 0deg));
  will-change: transform;
}

.landing-plate img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.landing:not(.is-light) .landing-plate {
  border-color: rgba(255, 255, 255, 0.16);
  background-color: rgba(23, 27, 45, 0.42);
  box-shadow:
    0 28px 64px -8px rgba(0, 0, 0, 0.54),
    0 0 24px -8px rgba(139, 92, 246, 0.18);
}

.landing-plate--1 {
  top: 14%;
  left: 10%;
  width: clamp(148px, 13.5vw, 198px);
  aspect-ratio: 3 / 4;
  --plate-rotate: -8deg;
}

.landing-plate--2 {
  top: 38%;
  left: 2.5%;
  width: clamp(180px, 16.5vw, 242px);
  aspect-ratio: 4 / 5;
  --plate-rotate: -5deg;
}

.landing-plate--3 {
  top: 12%;
  right: 7%;
  width: clamp(168px, 15.5vw, 230px);
  aspect-ratio: 4 / 5;
  --plate-rotate: 7deg;
}

.landing-plate--4 {
  top: 38%;
  right: 1.8%;
  width: clamp(106px, 9.5vw, 144px);
  aspect-ratio: 1 / 1;
  --plate-rotate: -4deg;
}

.landing-plate--5 {
  top: 63%;
  right: 9.5%;
  width: clamp(160px, 14.5vw, 214px);
  aspect-ratio: 4 / 3;
  --plate-rotate: -3deg;
}

/* 中等宽度：中央内容占满 720px，环绕卡会压到文字，改成一排 */
@media (max-width: 1199px) {
  /* 环绕卡改成一排后不再自动吸底，整组内容垂直居中 */
  .landing-hero {
    justify-content: center;
  }

  .landing-plates {
    position: static;
    display: flex;
    justify-content: center;
    gap: var(--vs-space-12);
    margin-bottom: clamp(20px, 4vh, 36px);
  }

  .landing-plate {
    position: relative;
    width: clamp(88px, 20vw, 140px);
    aspect-ratio: 3 / 4;
    border-radius: 16px;
    box-shadow: var(--vs-shadow-s1);
  }

  .landing-plate img {
    border-radius: 15px;
  }

  .landing-plate--3,
  .landing-plate--4 {
    display: none;
  }

  .landing-center {
    margin: 0;
  }
}

/* ---------- 移动端 ---------- */

@media (max-width: 767px) {
  .landing-hero {
    padding: var(--vs-space-20) var(--vs-space-16) var(--vs-space-24);
  }

  .landing-title {
    font-size: var(--vs-text-display-mobile);
    line-height: var(--vs-leading-display-mobile);
  }

  .landing-sub {
    margin-top: var(--vs-space-8);
    font-size: 15px;
    line-height: 22px;
  }

  .landing-search {
    height: 56px;
    margin-top: var(--vs-space-24);
    padding-left: var(--vs-space-20);
  }

  .landing-search__input {
    font-size: var(--vs-text-body);
    line-height: var(--vs-leading-body);
  }

  .landing-pills {
    gap: var(--vs-space-8);
  }

  .landing-pill {
    min-height: var(--vs-touch-target);
    padding: 0 var(--vs-space-12);
    font-size: var(--vs-text-body);
  }

  .landing-promo {
    flex-wrap: wrap;
    padding: var(--vs-space-16);
    border-radius: var(--vs-radius-lg);
  }

  .landing-promo__cta {
    width: 100%;
    justify-content: center;
    min-height: var(--vs-touch-target);
  }
}

@media (prefers-reduced-motion: reduce) {
  .landing-search,
  .landing-search__submit,
  .landing-pill,
  .landing-promo__cta {
    transition: none;
  }
}
</style>
