<template>
  <div id="addSpacePage" class="as-page" :class="{ 'is-dark': currentTheme === 'aurora' }">
    <!-- 顶部静态光学光带 -->
    <div class="as-ribbon" aria-hidden="true">
      <img
        :src="ribbonAsset.src"
        alt=""
        :width="ribbonAsset.width"
        :height="ribbonAsset.height"
        decoding="async"
      />
    </div>

    <div class="as-shell">
      <header class="as-header">
        <button type="button" class="as-back vs-focus-ring" @click="goBack">
          <ArrowLeft :size="16" aria-hidden="true" />
          <span>返回</span>
        </button>

        <div class="as-title-row">
          <h1 class="as-title">{{ pageTitle }}</h1>
          <span class="as-type-pill">
            <Users v-if="isTeamSpace" :size="13" aria-hidden="true" />
            <Folder v-else :size="13" aria-hidden="true" />
            <span>{{ isTeamSpace ? '团队协作空间' : '个人私密空间' }}</span>
          </span>
        </div>
      </header>

      <div class="as-grid">
        <!-- 左侧：空间配置表单 -->
        <section class="as-card vs-glass vs-glass-g2 vs-shadow-2" aria-labelledby="as-form-heading">
          <div class="as-preview-bar">
            <span
              class="as-preview-icon"
              :class="{ 'is-ready': !!spaceForm.spaceName?.trim() }"
              aria-hidden="true"
            >
              <Users v-if="isTeamSpace" :size="22" :stroke-width="1.7" />
              <Folder v-else :size="22" :stroke-width="1.7" />
            </span>
            <div class="as-preview-meta">
              <h2 id="as-form-heading" class="as-preview-name">
                {{
                  spaceForm.spaceName?.trim() || (isTeamSpace ? '未命名团队空间' : '未命名个人空间')
                }}
              </h2>
              <p class="as-preview-sub">
                {{ selectedLevelSummary || '填写空间名称并选择合适的容量级别' }}
              </p>
            </div>
          </div>

          <a-form
            name="spaceForm"
            layout="vertical"
            :model="spaceForm"
            class="as-form"
            @finish="handSubmit"
          >
            <a-form-item
              name="spaceName"
              label="空间名称"
              :rules="[{ required: true, message: '请输入空间名称' }]"
            >
              <a-input
                v-model:value="spaceForm.spaceName"
                placeholder="例如：设计灵感库、品牌视觉资产"
                allow-clear
                size="large"
              />
            </a-form-item>

            <a-form-item
              name="spaceLevel"
              label="空间级别"
              :rules="[{ required: true, message: '请选择空间级别' }]"
            >
              <a-select
                v-model:value="spaceForm.spaceLevel"
                :options="SPACE_LEVEL_OPTIONS"
                placeholder="选择空间容量级别"
                allow-clear
                size="large"
              />
            </a-form-item>

            <a-form-item class="as-submit-item">
              <button type="submit" class="as-submit-btn vs-focus-ring" :disabled="loading">
                <Save v-if="isEdit && !loading" :size="17" aria-hidden="true" />
                <Plus v-else-if="!loading" :size="17" aria-hidden="true" />
                <span>{{ loading ? '处理中…' : isEdit ? '保存修改' : '创建空间' }}</span>
              </button>
            </a-form-item>
          </a-form>
        </section>

        <!-- 右侧：空间级别说明与快捷选择 -->
        <section
          class="as-card vs-glass vs-glass-g2 vs-shadow-2"
          aria-labelledby="as-level-heading"
        >
          <header class="as-card__head">
            <h2 id="as-level-heading" class="as-card__title">空间级别与配额</h2>
            <p class="as-card__sub">点击任意档位即可同步选中到左侧表单。</p>
          </header>

          <div
            v-if="spaceLevelList.length > 0"
            class="as-level-list"
            role="radiogroup"
            aria-label="空间级别"
          >
            <label
              v-for="level in spaceLevelList"
              :key="level.value"
              class="as-level-item"
              :class="{ 'is-selected': spaceForm.spaceLevel === level.value }"
            >
              <input
                v-model="spaceForm.spaceLevel"
                type="radio"
                name="space-capacity-level"
                class="vs-visually-hidden"
                :value="level.value"
                :disabled="loading || level.value === undefined"
              />
              <span class="as-level-item__main">
                <span class="as-level-item__title-row">
                  <span class="as-level-item__name">{{ level.text }}</span>
                  <span
                    v-if="spaceForm.spaceLevel === level.value"
                    class="as-level-badge"
                    aria-hidden="true"
                  >
                    已选
                  </span>
                </span>
                <span class="as-level-item__stats">
                  <span class="as-stat">
                    <HardDrive :size="14" aria-hidden="true" />
                    <span>{{ formatSize(level.maxSize ?? 0) }}</span>
                  </span>
                  <span class="as-stat">
                    <ImageIcon :size="14" aria-hidden="true" />
                    <span>{{ level.maxCount }} 张图片</span>
                  </span>
                </span>
              </span>

              <span class="as-level-check" aria-hidden="true">
                <Check v-if="spaceForm.spaceLevel === level.value" :size="16" :stroke-width="2.5" />
              </span>
            </label>
          </div>

          <p v-else-if="levelsLoading" class="as-level-empty">正在加载空间级别配置…</p>

          <div v-else class="as-level-empty-box">
            <p class="as-level-empty">{{ levelsError || '暂未获取到空间级别配置' }}</p>
            <button type="button" class="as-retry-btn vs-focus-ring" @click="fetchSpaceLevelList">
              重新加载
            </button>
          </div>

          <div class="as-upgrade-note">
            <Info :size="15" aria-hidden="true" />
            <span>如需开通专业版或旗舰版空间配额，请联系管理员升级。</span>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, computed, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import {
  ArrowLeft,
  Check,
  Folder,
  HardDrive,
  Image as ImageIcon,
  Info,
  Plus,
  Save,
  Users,
} from 'lucide-vue-next'
import {
  addSpaceUsingPost,
  getSpaceVoByIdUsingGet,
  listSpaceLevelUsingGet,
  updateSpaceUsingPost,
} from '@/api/spaceController.ts'
import { useRouter, useRoute } from 'vue-router'
import { SPACE_LEVEL_OPTIONS, SPACE_TYPE_ENUM } from '@/constants/space.ts'
import { formatSize, toId } from '@/utils'
import { useTheme } from '@/composables/useTheme'
import { DS3_OPTICAL_RIBBON } from '@/assets/ds3/brandMedia'

const router = useRouter()
const route = useRoute()
const { currentTheme } = useTheme()

const ribbonAsset = computed(() =>
  currentTheme.value === 'aurora' ? DS3_OPTICAL_RIBBON.dark : DS3_OPTICAL_RIBBON.light,
)

const loading = ref<boolean>(false)
const levelsLoading = ref<boolean>(false)
const levelsError = ref<string>('')
const space = ref<API.SpaceVO>()
const spaceLevelList = ref<API.SpaceLevel[]>([])

type SpaceForm = API.SpaceAddRequest & { id?: number }
const spaceForm = reactive<SpaceForm>({})

const isEdit = computed(() => Boolean(route.query?.id))

const spaceType = computed(() => {
  if (route.query?.type !== undefined) {
    return Number(route.query.type)
  }
  return space.value?.spaceType ?? SPACE_TYPE_ENUM.PRIVATE
})

const isTeamSpace = computed(() => spaceType.value === SPACE_TYPE_ENUM.TEAM)

const pageTitle = computed(() => {
  if (isEdit.value) return '编辑空间'
  return isTeamSpace.value ? '创建团队空间' : '创建个人空间'
})

const selectedLevelSummary = computed(() => {
  const current = spaceLevelList.value.find((item) => item.value === spaceForm.spaceLevel)
  if (!current) return ''
  return `${current.text} · ${formatSize(current.maxSize ?? 0)} / ${current.maxCount} 张`
})

const handSubmit = async () => {
  loading.value = true
  try {
    const spaceId = space.value?.id
    let res
    if (spaceId) {
      res = await updateSpaceUsingPost({ id: spaceId, ...spaceForm })
    } else {
      res = await addSpaceUsingPost({ ...spaceForm, spaceType: spaceType.value })
    }
    if (res.data.code === 0) {
      message.success(spaceId ? '空间已更新' : '空间创建成功')
      if (spaceId) {
        await router.push(`/space/${spaceId}`)
      } else {
        await router.push('/my_space')
      }
    } else {
      message.error((spaceId ? '修改失败' : '创建失败') + '：' + res.data.message)
    }
  } catch {
    message.error(space.value?.id ? '修改空间失败，请稍后重试' : '创建空间失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

const getOldSpace = async () => {
  const id = route.query?.id
  if (id) {
    try {
      const res = await getSpaceVoByIdUsingGet({ id: toId(id as string) as number })
      if (res.data.code === 0 && res.data.data) {
        const data = res.data.data
        space.value = data
        spaceForm.spaceName = data.spaceName
        spaceForm.spaceLevel = data.spaceLevel
      }
    } catch {
      message.error('获取空间信息失败')
    }
  }
}

const fetchSpaceLevelList = async () => {
  levelsLoading.value = true
  levelsError.value = ''
  try {
    const res = await listSpaceLevelUsingGet()
    if (res.data.code === 0 && res.data.data) {
      spaceLevelList.value = res.data.data
    } else {
      levelsError.value = res.data.message || '获取空间级别配置失败'
      message.error('获取空间级别信息失败')
    }
  } catch {
    levelsError.value = '空间级别接口暂时不可用，仍可从左侧下拉框选择级别'
    message.error('获取空间级别信息失败')
  } finally {
    levelsLoading.value = false
  }
}

const goBack = () => {
  router.back()
}

onMounted(() => {
  void getOldSpace()
  void fetchSpaceLevelList()
})
</script>

<style scoped lang="less">
.as-page {
  position: relative;
  min-height: calc(100vh - var(--shell-header-offset, 72px));
  margin-top: calc(var(--shell-header-offset, 72px) * -1);
  padding: calc(var(--shell-header-offset, 72px) + var(--vs-space-24)) var(--vs-space-24)
    var(--vs-space-64);
  background: var(--vs-canvas);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  overflow-x: clip;
}

.as-ribbon {
  position: absolute;
  inset: 0 0 auto 0;
  height: 440px;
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

.as-page.is-dark .as-ribbon img {
  opacity: 0.54;
}

.as-shell {
  position: relative;
  z-index: 1;
  max-width: 1080px;
  margin: 0 auto;
}

/* ========== 顶部栏 ========== */
.as-header {
  display: flex;
  align-items: center;
  gap: var(--vs-space-16);
  flex-wrap: wrap;
  margin-bottom: var(--vs-space-24);
}

.as-back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 14px;
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  color: var(--vs-ink);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  box-shadow: var(--vs-chip-shadow);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);

  &:hover {
    background: var(--vs-chip-bg-hover);
    border-color: color-mix(in oklab, var(--vs-accent) 32%, transparent);
    color: var(--vs-accent);
  }
}

.as-title-row {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  flex-wrap: wrap;
}

.as-title {
  margin: 0;
  font-size: var(--vs-text-page-title);
  line-height: var(--vs-leading-page-title);
  font-weight: var(--vs-weight-semibold);
  letter-spacing: -0.02em;
  color: var(--vs-ink);
}

.as-type-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 12px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-accent-soft);
  border: 1px solid color-mix(in oklab, var(--vs-accent) 22%, transparent);
  color: var(--vs-accent);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
}

/* ========== 双栏卡片 ========== */
.as-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: var(--vs-space-24);
  align-items: start;
}

.as-card {
  border-radius: var(--vs-radius-xl);
  padding: var(--vs-space-24);
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-20);
}

.as-preview-bar {
  display: flex;
  align-items: center;
  gap: var(--vs-space-16);
  padding-bottom: var(--vs-space-20);
  border-bottom: 1px solid var(--vs-rule);
}

.as-preview-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  border-radius: var(--vs-radius-lg);
  border: 1px solid var(--vs-chip-border);
  background: var(--vs-chip-bg);
  color: var(--vs-ink-muted);
  box-shadow: var(--vs-chip-shadow);
  transition:
    background-color var(--vs-duration-state) var(--vs-ease-out),
    color var(--vs-duration-state) var(--vs-ease-out),
    border-color var(--vs-duration-state) var(--vs-ease-out);

  &.is-ready {
    background: var(--vs-accent-soft);
    border-color: color-mix(in oklab, var(--vs-accent) 28%, transparent);
    color: var(--vs-accent);
  }
}

.as-preview-meta {
  min-width: 0;
  flex: 1;
}

.as-preview-name {
  margin: 0 0 4px;
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.as-preview-sub {
  margin: 0;
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  color: var(--vs-ink-muted);
  font-variant-numeric: tabular-nums;
}

/* ========== 表单 ========== */
.as-form {
  :deep(.ant-form-item) {
    margin-bottom: var(--vs-space-20);
  }

  :deep(.ant-input-affix-wrapper),
  :deep(.ant-select .ant-select-selector) {
    min-height: var(--vs-control-height-input) !important;
    border-radius: var(--vs-radius-md) !important;
  }
}

.as-submit-item {
  margin-top: var(--vs-space-8);
  margin-bottom: 0 !important;
}

.as-submit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: var(--vs-touch-target);
  padding: 0 var(--vs-space-24);
  border: 0;
  border-radius: var(--vs-radius-md);
  background: var(--vs-cta-bg);
  color: var(--vs-ink-on-accent);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-semibold);
  box-shadow: var(--vs-cta-shadow);
  cursor: pointer;
  transition:
    background var(--vs-duration-state) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);

  &:hover:not(:disabled) {
    background: var(--vs-cta-bg-hover);
    transform: translateY(-0.5px);
  }

  &:active:not(:disabled) {
    background: var(--vs-accent-pressed);
    transform: translateY(0.5px);
  }

  &:disabled {
    background: var(--vs-raised);
    color: var(--vs-ink-disabled);
    box-shadow: none;
    cursor: not-allowed;
  }
}

/* ========== 级别列表 ========== */
.as-card__head {
  padding-bottom: var(--vs-space-16);
  border-bottom: 1px solid var(--vs-rule);
}

.as-card__title {
  margin: 0 0 4px;
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.as-card__sub {
  margin: 0;
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  color: var(--vs-ink-muted);
}

.as-level-list {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-12);
}

.as-level-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vs-space-16);
  width: 100%;
  padding: var(--vs-space-16);
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-lg);
  background: var(--vs-chip-bg);
  color: var(--vs-ink);
  text-align: left;
  box-shadow: var(--vs-chip-shadow);
  cursor: pointer;
  transition:
    background var(--vs-duration-state) var(--vs-ease-out),
    border-color var(--vs-duration-state) var(--vs-ease-out),
    box-shadow var(--vs-duration-state) var(--vs-ease-out);

  &:hover:not(:has(> input:disabled)) {
    background: var(--vs-chip-bg-hover);
    border-color: color-mix(in oklab, var(--vs-accent) 36%, transparent);
  }

  &:active:not(:has(> input:disabled)) {
    border-color: var(--vs-accent-pressed);
  }

  &:has(> input:focus-visible) {
    outline: 2px solid var(--vs-focus);
    outline-offset: 2px;
  }

  &:has(> input:disabled) {
    cursor: not-allowed;
  }

  &.is-selected {
    background: var(--vs-chip-selected-bg);
    border-color: color-mix(in oklab, var(--vs-accent) 45%, transparent);
    box-shadow: var(--vs-chip-selected-shadow);
  }
}

.as-level-item__main {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.as-level-item__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.as-level-item__name {
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.as-level-badge {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 8px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-accent);
  color: var(--vs-ink-on-accent);
  font-size: 11px;
  font-weight: var(--vs-weight-medium);
}

.as-level-item__stats {
  display: flex;
  align-items: center;
  gap: var(--vs-space-16);
  flex-wrap: wrap;
  font-variant-numeric: tabular-nums;
}

.as-stat {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

.as-level-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  border-radius: var(--vs-radius-pill);
  border: 1.5px solid var(--vs-control-border);
  color: var(--vs-ink-on-accent);
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out);
}

.as-level-item.is-selected .as-level-check {
  background: var(--vs-accent);
  border-color: var(--vs-accent);
}

.as-level-empty-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--vs-space-12);
  padding: var(--vs-space-20) 0;
}

.as-level-empty {
  margin: 0;
  text-align: center;
  font-size: var(--vs-text-body);
  color: var(--vs-ink-muted);
}

.as-retry-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 34px;
  padding: 0 16px;
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  color: var(--vs-ink);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  box-shadow: var(--vs-chip-shadow);
  cursor: pointer;

  &:hover {
    background: var(--vs-chip-bg-hover);
    color: var(--vs-accent);
  }
}

.as-upgrade-note {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  border-radius: var(--vs-radius-md);
  background: color-mix(in oklab, var(--vs-raised) 72%, transparent);
  border: 1px solid var(--vs-rule);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  color: var(--vs-ink-muted);

  svg {
    flex-shrink: 0;
    color: var(--vs-accent);
  }
}

@media (max-width: 900px) {
  .as-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .as-page {
    padding: calc(var(--shell-header-offset, 72px) + var(--vs-space-16)) var(--vs-space-16)
      var(--vs-space-48);
  }

  .as-card {
    padding: var(--vs-space-20);
    border-radius: var(--vs-radius-lg);
  }
}
</style>
