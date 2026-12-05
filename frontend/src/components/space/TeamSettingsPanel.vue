<template>
  <section
    class="team-panel vs-glass vs-glass-g2 vs-shadow-1"
    aria-labelledby="team-settings-title"
  >
    <div class="team-panel__head">
      <h2 id="team-settings-title" class="team-panel__title">设置</h2>
      <p class="team-panel__note">空间名称与容量来自服务端，不能在这里改级别或类型。</p>
    </div>

    <form class="team-form" novalidate @submit.prevent="save">
      <label class="team-label" for="team-name-input">空间名称</label>
      <div class="team-form__row">
        <input
          id="team-name-input"
          v-model="name"
          class="team-input"
          type="text"
          maxlength="30"
          autocomplete="off"
          :disabled="!canManage || saving"
          aria-describedby="team-name-hint"
        />
        <button
          type="submit"
          class="team-btn team-btn--accent vs-focus-ring"
          :disabled="!canManage || saving || !dirty || !name.trim()"
        >
          {{ saving ? '保存中…' : '保存' }}
        </button>
      </div>
      <p id="team-name-hint" class="team-hint">
        {{
          canManage ? `1–30 个字符，当前 ${name.trim().length} 个。` : '只有空间创建者可以改名。'
        }}
      </p>
      <p v-if="error" class="team-message team-message--error" role="alert">{{ error }}</p>
      <p v-else-if="saved" class="team-message" role="status">名称已保存。</p>
    </form>

    <dl class="team-meta-list">
      <div class="team-meta-row">
        <dt>空间类型</dt>
        <dd>{{ SPACE_TYPE_MAP[space.spaceType ?? 0] || '未知' }}</dd>
      </div>
      <div class="team-meta-row">
        <dt>空间级别</dt>
        <dd>{{ SPACE_LEVEL_MAP[space.spaceLevel ?? 0] || '未知' }}</dd>
      </div>
      <div class="team-meta-row">
        <dt>创建者</dt>
        <dd>{{ space.user?.userName || space.user?.userAccount || '未知' }}</dd>
      </div>
      <div class="team-meta-row">
        <dt>创建时间</dt>
        <dd>{{ createdText }}</dd>
      </div>
      <div class="team-meta-row">
        <dt>成员</dt>
        <dd>{{ memberCount === null ? '需要管理权限才能查看' : `${memberCount} 位` }}</dd>
      </div>
      <div class="team-meta-row">
        <dt>作品</dt>
        <dd>{{ pictureTotal }} 件</dd>
      </div>
      <div class="team-meta-row">
        <dt>容量</dt>
        <dd class="team-capacity">
          <span>{{ formatSize(space.totalSize || 0) }} / {{ formatSize(space.maxSize || 0) }}</span>
          <span class="team-capacity__bar" role="img" :aria-label="`已用 ${capacityPercent}%`">
            <span :style="{ width: `${capacityPercent}%` }"></span>
          </span>
        </dd>
      </div>
    </dl>

    <div class="team-actions">
      <button
        v-if="canAnalyze"
        type="button"
        class="team-btn vs-focus-ring"
        @click="$emit('open-analyze')"
      >
        <BarChart3 :size="16" aria-hidden="true" />
        <span>查看数据统计</span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import dayjs from 'dayjs'
import { BarChart3 } from 'lucide-vue-next'
import { editSpaceUsingPost } from '@/api/spaceController'
import { SPACE_LEVEL_MAP, SPACE_TYPE_MAP } from '@/constants/space'
import { formatSize } from '@/utils'

const props = withDefaults(
  defineProps<{
    space: API.SpaceVO
    memberCount?: number | null
    pictureTotal?: number
    canManage?: boolean
    canAnalyze?: boolean
  }>(),
  {
    memberCount: null,
    pictureTotal: 0,
    canManage: false,
    canAnalyze: false,
  },
)

const emit = defineEmits<{
  (e: 'renamed', name: string): void
  (e: 'open-analyze'): void
}>()

const name = ref(props.space.spaceName ?? '')
const saving = ref(false)
const error = ref('')
const saved = ref(false)

// 父组件重新拉取空间后，输入框跟着服务端的值走
watch(
  () => props.space.spaceName,
  (value) => {
    const next = value ?? ''
    // 自己保存成功后父组件会把新名字回填进来：此时输入框已经是新值，不能清掉成功提示
    if (next === name.value) return
    name.value = next
    saved.value = false
    error.value = ''
  },
)

const dirty = computed(() => name.value.trim() !== (props.space.spaceName ?? ''))

const createdText = computed(() => {
  const raw = props.space.createTime
  if (!raw) return '未知'
  const date = dayjs(raw)
  return date.isValid() ? date.format('YYYY 年 M 月 D 日') : '未知'
})

const capacityPercent = computed(() => {
  const max = props.space.maxSize || 0
  if (!max) return 0
  return Math.min(100, Math.round(((props.space.totalSize || 0) / max) * 100))
})

const save = async () => {
  const next = name.value.trim()
  if (!props.canManage || saving.value || !next || !dirty.value) return
  if (next.length > 30) {
    error.value = '空间名称不能超过 30 个字符'
    return
  }
  saving.value = true
  error.value = ''
  saved.value = false
  try {
    const res = await editSpaceUsingPost({ id: props.space.id, spaceName: next })
    if (res.data.code === 0 && res.data.data) {
      saved.value = true
      emit('renamed', next)
    } else {
      error.value = res.data.message || '保存失败，请稍后重试'
    }
  } catch {
    error.value = '保存失败，请检查网络后重试'
  } finally {
    saving.value = false
  }
}

// 输入内容变化后清掉上一次的结果提示
watch(name, () => {
  saved.value = false
  error.value = ''
})
</script>

<style scoped>
.team-panel {
  max-width: 880px;
  padding: clamp(20px, 3vw, 32px);
  border-radius: var(--vs-radius-xl);
}

.team-panel__head {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--vs-space-8) var(--vs-space-16);
  padding-bottom: var(--vs-space-12);
  border-bottom: 1px solid color-mix(in oklab, var(--vs-rule) 65%, transparent);
}

.team-panel__title {
  margin: 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
}

.team-panel__note {
  flex: 1;
  min-width: 220px;
  margin: 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  text-align: right;
}

.team-form {
  margin-top: var(--vs-space-24);
}

.team-label {
  display: block;
  margin-bottom: var(--vs-space-8);
  color: var(--vs-ink);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  font-weight: var(--vs-weight-medium);
}

.team-form__row {
  display: flex;
  gap: var(--vs-space-12);
  max-width: 560px;
}

.team-input {
  flex: 1;
  min-width: 0;
  height: var(--vs-control-height-input);
  padding: 0 var(--vs-space-16);
  border: 1px solid var(--vs-input-border);
  border-radius: var(--vs-radius-md);
  background: var(--vs-input-bg);
  box-shadow: var(--vs-input-shadow);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  transition:
    border-color var(--vs-duration-focus) var(--vs-ease-out),
    background-color var(--vs-duration-focus) var(--vs-ease-out),
    box-shadow var(--vs-duration-focus) var(--vs-ease-out);
}

.team-input:focus {
  border-color: color-mix(in oklab, var(--vs-accent) 60%, transparent);
  background: var(--vs-surface);
  box-shadow:
    var(--vs-input-shadow),
    0 0 0 3px var(--vs-focus-halo);
  outline: none;
}

.team-input:disabled {
  color: var(--vs-ink-muted);
  cursor: not-allowed;
}

.team-hint {
  margin: var(--vs-space-8) 0 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

.team-message {
  margin: var(--vs-space-8) 0 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

.team-message--error {
  color: var(--vs-danger);
}

.team-meta-list {
  display: grid;
  gap: 0;
  max-width: 560px;
  margin: var(--vs-space-32) 0 0;
  padding: 0;
}

.team-meta-row {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  gap: var(--vs-space-16);
  padding: var(--vs-space-12) 0;
  border-bottom: 1px solid var(--vs-rule);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
}

.team-meta-row dt {
  color: var(--vs-ink-muted);
}

.team-meta-row dd {
  margin: 0;
  color: var(--vs-ink);
}

.team-capacity {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
}

.team-capacity__bar {
  display: block;
  flex: 1;
  max-width: 160px;
  height: 6px;
  overflow: hidden;
  border-radius: var(--vs-radius-pill);
  background-color: var(--vs-raised);
}

.team-capacity__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--vs-cta-bg);
}

.team-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--vs-space-12);
  margin-top: var(--vs-space-32);
}

.team-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-8);
  min-block-size: var(--vs-control-height-button);
  padding: 0 var(--vs-space-20);
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  box-shadow: var(--vs-chip-shadow);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out);
}

.team-btn:hover:not(:disabled) {
  border-color: color-mix(in oklab, var(--vs-accent) 34%, transparent);
  background: var(--vs-chip-bg-hover);
}

.team-btn--accent {
  border-color: transparent;
  background: var(--vs-cta-bg);
  color: var(--vs-ink-on-accent);
  box-shadow: var(--vs-cta-shadow);
}

.team-btn--accent:hover:not(:disabled) {
  border-color: transparent;
  background: var(--vs-cta-bg-hover);
}

.team-btn:disabled {
  cursor: not-allowed;
}

/* 强调按钮禁用时退回中性填充：半透明的紫色仍像可点的主按钮 */
.team-btn--accent:disabled {
  border-color: transparent;
  background-color: var(--vs-raised);
  color: var(--vs-ink-muted);
}

@media (max-width: 767px) {
  .team-panel__note {
    flex-basis: 100%;
    text-align: left;
  }

  .team-form__row {
    flex-direction: column;
  }

  .team-btn,
  .team-input {
    height: var(--vs-touch-target);
  }

  /* 竖排时 flex 的基准尺寸会压过 height，输入框会缩到内容高度 */
  .team-input {
    flex: none;
  }

  .team-meta-row {
    grid-template-columns: 80px minmax(0, 1fr);
    gap: var(--vs-space-12);
  }
}
</style>
