<template>
  <div id="mySpacePage" class="ms-page" :class="{ 'is-dark': currentTheme === 'aurora' }">
    <div class="ms-ribbon" aria-hidden="true">
      <img
        :src="ribbonAsset.src"
        alt=""
        :width="ribbonAsset.width"
        :height="ribbonAsset.height"
        decoding="async"
      />
    </div>

    <section class="ms-card vs-glass vs-glass-g2 vs-shadow-2" aria-live="polite">
      <span class="ms-icon" :class="{ 'is-error': !!errorMessage }" aria-hidden="true">
        <AlertCircle v-if="errorMessage" :size="26" :stroke-width="1.7" />
        <Folder v-else :size="26" :stroke-width="1.7" />
      </span>

      <template v-if="errorMessage">
        <h1 class="ms-title">无法进入个人空间</h1>
        <p class="ms-sub">{{ errorMessage }}</p>
        <div class="ms-actions">
          <button
            type="button"
            class="ms-btn ms-btn--primary vs-focus-ring"
            @click="checkUserSpace"
          >
            <RefreshCw :size="15" aria-hidden="true" />
            <span>重试</span>
          </button>
          <router-link to="/add_space" class="ms-btn ms-btn--secondary vs-focus-ring">
            创建空间
          </router-link>
        </div>
      </template>

      <template v-else>
        <h1 class="ms-title">正在前往我的空间</h1>
        <p class="ms-sub">正在检查你的个人空间配置，稍后将自动跳转。</p>
        <div class="ms-status" role="status">
          <Loader2 :size="18" class="ms-spin" aria-hidden="true" />
          <span>加载中…</span>
        </div>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { AlertCircle, Folder, Loader2, RefreshCw } from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/userLogin.ts'
import { listSpaceVoByPageUsingPost } from '@/api/spaceController.ts'
import { SPACE_TYPE_ENUM } from '@/constants/space.ts'
import { useTheme } from '@/composables/useTheme'
import { DS3_OPTICAL_RIBBON } from '@/assets/ds3/brandMedia'

const router = useRouter()
const loginUserStore = useLoginUserStore()
const { currentTheme } = useTheme()

const ribbonAsset = computed(() =>
  currentTheme.value === 'aurora' ? DS3_OPTICAL_RIBBON.dark : DS3_OPTICAL_RIBBON.light,
)
const errorMessage = ref('')

const checkUserSpace = async () => {
  errorMessage.value = ''
  const loginUser = loginUserStore.loginUser.id
  if (!loginUser) {
    await router.replace('/user/login')
    return
  }
  try {
    const res = await listSpaceVoByPageUsingPost({
      userId: loginUser,
      current: 1,
      pageSize: 1,
      spaceType: SPACE_TYPE_ENUM.PRIVATE,
    })
    if (res.data.code === 0 && res.data.data) {
      const records = res.data.data.records ?? []
      if (records.length > 0) {
        const space = records[0]
        await router.replace(`/space/${space.id}`)
      } else {
        message.info('您还没有个人空间，请先创建')
        await router.push('/add_space')
      }
    } else {
      errorMessage.value = res.data.message || '获取个人空间失败，请稍后重试'
    }
  } catch {
    errorMessage.value = '网络异常，暂时无法获取个人空间信息'
  }
}

onMounted(() => {
  void checkUserSpace()
})
</script>

<style scoped lang="less">
.ms-page {
  position: relative;
  min-height: calc(100vh - var(--shell-header-offset, 72px));
  margin-top: calc(var(--shell-header-offset, 72px) * -1);
  padding: calc(var(--shell-header-offset, 72px) + var(--vs-space-32)) var(--vs-space-24)
    var(--vs-space-64);
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--vs-canvas);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  overflow-x: clip;
}

.ms-ribbon {
  position: absolute;
  inset: 0 0 auto 0;
  height: 460px;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(180deg, #000 0%, rgba(0, 0, 0, 0.7) 58%, transparent 100%);
  mask-image: linear-gradient(180deg, #000 0%, rgba(0, 0, 0, 0.7) 58%, transparent 100%);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 22%;
    opacity: 0.72;
  }
}

.ms-page.is-dark .ms-ribbon img {
  opacity: 0.54;
}

.ms-card {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 440px;
  padding: var(--vs-space-32) var(--vs-space-24);
  border-radius: var(--vs-radius-xl);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--vs-space-12);
}

.ms-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-accent-soft);
  border: 1px solid color-mix(in oklab, var(--vs-accent) 26%, transparent);
  color: var(--vs-accent);
  margin-bottom: var(--vs-space-4);

  &.is-error {
    background: color-mix(in oklab, var(--vs-danger) 12%, transparent);
    border-color: color-mix(in oklab, var(--vs-danger) 28%, transparent);
    color: var(--vs-danger);
  }
}

.ms-title {
  margin: 0;
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.ms-sub {
  margin: 0;
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  color: var(--vs-ink-muted);
}

.ms-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: var(--vs-space-8);
  padding: 6px 14px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  border: 1px solid var(--vs-chip-border);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink-muted);
}

.ms-spin {
  animation: ms-rotate 0.9s linear infinite;
  color: var(--vs-accent);
}

@keyframes ms-rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ms-spin {
    animation: none;
  }
}

.ms-actions {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  margin-top: var(--vs-space-8);
}

.ms-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: var(--vs-control-height-button);
  padding: 0 var(--vs-space-20);
  border-radius: var(--vs-radius-md);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  text-decoration: none;
  cursor: pointer;
}

.ms-btn--primary {
  border: 0;
  background: var(--vs-cta-bg);
  color: var(--vs-ink-on-accent);
  box-shadow: var(--vs-cta-shadow);
}

.ms-btn--secondary {
  border: 1px solid var(--vs-chip-border);
  background: var(--vs-chip-bg);
  color: var(--vs-ink);
  box-shadow: var(--vs-chip-shadow);
}
</style>
