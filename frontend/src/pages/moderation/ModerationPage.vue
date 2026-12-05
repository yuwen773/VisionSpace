<template>
  <div id="moderationPage" class="mod-page" :class="{ 'is-dark': currentTheme === 'aurora' }">
    <div class="mod-ribbon" aria-hidden="true">
      <img
        :src="ribbonAsset.src"
        alt=""
        :width="ribbonAsset.width"
        :height="ribbonAsset.height"
        decoding="async"
      />
    </div>

    <div class="mod-shell">
      <header class="mod-header">
        <span class="mod-header__icon" aria-hidden="true">
          <ShieldCheck :size="22" :stroke-width="1.8" />
        </span>
        <div>
          <h1 class="mod-title">内容处置台</h1>
          <p class="mod-subtitle">
            隔离违规资源并保留处置记录。处置只改变可见性，不改变归属与成员关系；这里不展示任何资源内容。
          </p>
        </div>
      </header>

      <!-- 隔离操作 -->
      <section class="mod-card vs-glass vs-glass-g2 vs-shadow-2" aria-labelledby="mod-action-title">
        <h2 id="mod-action-title" class="mod-card__title">隔离资源</h2>
        <form class="mod-form" @submit.prevent="doQuarantine">
          <div class="mod-field mod-field--type">
            <label for="mod-resource-type" class="mod-label">资源类型</label>
            <a-select id="mod-resource-type" v-model:value="form.resourceType" class="mod-control">
              <a-select-option value="picture">图片</a-select-option>
              <a-select-option value="feedback-attachment">反馈附件</a-select-option>
            </a-select>
          </div>

          <!-- 资源标识按十进制字符串输入：雪花值超出 JS 安全整数范围，
               用数字控件会丢精度，处置动作会落到别的资源上 -->
          <div class="mod-field mod-field--id">
            <label for="mod-resource-id" class="mod-label">资源 ID</label>
            <a-input
              id="mod-resource-id"
              v-model:value="form.resourceId"
              :maxlength="20"
              inputmode="numeric"
              placeholder="十进制数字 ID"
              class="mod-control"
            />
          </div>

          <div class="mod-field mod-field--reason">
            <label for="mod-reason" class="mod-label">处置理由</label>
            <a-textarea
              id="mod-reason"
              v-model:value="form.reason"
              :rows="2"
              :maxlength="500"
              placeholder="说明隔离原因（必填）"
              class="mod-control"
            />
          </div>

          <div class="mod-field mod-field--submit">
            <a-button
              type="primary"
              html-type="submit"
              :loading="submitting"
              class="mod-submit-btn"
            >
              隔离资源
            </a-button>
          </div>
        </form>
      </section>

      <!-- 隔离中的资源 -->
      <section class="mod-card vs-glass vs-glass-g2 vs-shadow-2" aria-labelledby="mod-list-title">
        <div class="mod-card__head">
          <div class="mod-card__title-group">
            <h2 id="mod-list-title" class="mod-card__title">隔离中的资源</h2>
            <span class="mod-count">{{ list.length }} 项</span>
          </div>
          <button
            type="button"
            class="mod-refresh-btn vs-focus-ring"
            :disabled="loading"
            @click="loadList"
          >
            <RefreshCw :size="14" :class="{ 'mod-spin': loading }" aria-hidden="true" />
            <span>刷新</span>
          </button>
        </div>

        <div v-if="!loading && list.length === 0" class="mod-empty">
          <ShieldCheck :size="26" aria-hidden="true" />
          <p>当前没有隔离中的资源</p>
        </div>

        <ul v-else class="mod-record-list">
          <li v-for="record in list" :key="recordKey(record)" class="mod-record-item">
            <div class="mod-record-main">
              <span class="mod-record-type">{{ resourceTypeText(record.resourceType) }}</span>
              <span class="mod-record-id">#{{ record.resourceId }}</span>
              <span class="mod-record-name">{{ record.resourceName || '（无名称）' }}</span>
              <span class="mod-record-status">{{ isolationStatusText(record.status) }}</span>
            </div>

            <div class="mod-record-meta">
              <span>处置人：{{ record.operatorUserName || record.operatorId || '-' }}</span>
              <span>处置时间：{{ formatDateTime(record.createTime) }}</span>
              <span v-if="record.reason">理由：{{ record.reason }}</span>
            </div>

            <div class="mod-record-actions">
              <a-button size="small" @click="showHistory(record)">处置历史</a-button>
              <a-button size="small" type="primary" @click="openRelease(record)">恢复</a-button>
            </div>
          </li>
        </ul>
      </section>

      <!-- 恢复确认 -->
      <a-modal
        v-model:open="releaseVisible"
        title="恢复资源"
        ok-text="确认恢复"
        cancel-text="取消"
        :confirm-loading="submitting"
        @ok="doRelease"
      >
        <p class="mod-modal-target">
          {{ resourceTypeText(releaseTarget?.resourceType) }} #{{ releaseTarget?.resourceId }}
        </p>
        <p class="mod-modal-hint">恢复不改变原有归属与成员关系，也不会扩大任何人的访问范围。</p>
        <label for="mod-release-reason" class="mod-label mod-modal-label">恢复理由</label>
        <a-textarea
          id="mod-release-reason"
          v-model:value="releaseReason"
          :rows="3"
          :maxlength="500"
          placeholder="填写恢复理由（必填）"
        />
      </a-modal>

      <!-- 处置历史 -->
      <a-modal v-model:open="historyVisible" title="处置历史" :footer="null">
        <p v-if="history.length === 0" class="mod-empty-inline">没有处置记录</p>
        <ul v-else class="mod-history-list">
          <li v-for="(item, index) in history" :key="index" class="mod-history-item">
            <div class="mod-history-top">
              <span class="mod-history-status">{{ isolationStatusText(item.status) }}</span>
              <span class="mod-history-time">{{ formatDateTime(item.createTime) }}</span>
            </div>
            <span class="mod-history-op"
              >操作者：{{ item.operatorUserName || item.operatorId || '-' }}</span
            >
            <span v-if="item.reason" class="mod-history-reason">理由：{{ item.reason }}</span>
          </li>
        </ul>
      </a-modal>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import { RefreshCw, ShieldCheck } from 'lucide-vue-next'
import {
  formatDateTime,
  historyUsingGet,
  isolationStatusText,
  listQuarantinedUsingGet,
  quarantineUsingPost,
  releaseUsingPost,
  resourceTypeText,
} from '@/api-custom/resourceProtection'
import { useTheme } from '@/composables/useTheme'
import { DS3_OPTICAL_RIBBON } from '@/assets/ds3/brandMedia'

const { currentTheme } = useTheme()
const ribbonAsset = computed(() =>
  currentTheme.value === 'aurora' ? DS3_OPTICAL_RIBBON.dark : DS3_OPTICAL_RIBBON.light,
)

const loading = ref(false)
const submitting = ref(false)
const list = ref<API.ModerationResourceVO[]>([])
const history = ref<API.ModerationResourceVO[]>([])
const historyVisible = ref(false)
const releaseVisible = ref(false)
const releaseReason = ref('')
const releaseTarget = ref<API.ModerationResourceVO | null>(null)

const form = reactive({
  resourceType: 'picture' as string,
  resourceId: '' as string,
  reason: '',
})

/** 只接受十进制数字的标识；空串与非法输入都在提交前拒绝 */
const isValidResourceId = (value: string) => /^[1-9]\d*$/.test(value.trim())

const recordKey = (record: API.ModerationResourceVO) =>
  `${record.resourceType ?? ''}-${record.resourceId ?? ''}-${record.createTime ?? ''}`

const loadList = async () => {
  loading.value = true
  try {
    const res = await listQuarantinedUsingGet()
    if (res.data.code === 0) {
      list.value = res.data.data ?? []
    } else {
      message.error(res.data.message || '加载隔离列表失败')
    }
  } catch {
    message.error('加载隔离列表失败')
  } finally {
    loading.value = false
  }
}

const doQuarantine = async () => {
  if (!isValidResourceId(form.resourceId)) {
    message.warning('请填写正确的资源 ID')
    return
  }
  if (!form.reason.trim()) {
    message.warning('处置理由不能为空')
    return
  }
  submitting.value = true
  try {
    const res = await quarantineUsingPost({
      resourceType: form.resourceType,
      resourceId: form.resourceId.trim(),
      reason: form.reason.trim(),
    })
    if (res.data.code === 0) {
      message.success('资源已隔离')
      form.resourceId = ''
      form.reason = ''
      await loadList()
    } else {
      message.error(res.data.message || '隔离失败')
    }
  } catch {
    message.error('隔离失败')
  } finally {
    submitting.value = false
  }
}

const openRelease = (record: API.ModerationResourceVO) => {
  releaseTarget.value = record
  releaseReason.value = ''
  releaseVisible.value = true
}

const doRelease = async () => {
  const target = releaseTarget.value
  if (!target?.resourceId) return
  if (!releaseReason.value.trim()) {
    message.warning('恢复理由不能为空')
    return
  }
  submitting.value = true
  try {
    const res = await releaseUsingPost({
      resourceType: target.resourceType ?? 'picture',
      resourceId: target.resourceId,
      reason: releaseReason.value.trim(),
    })
    if (res.data.code === 0) {
      message.success('资源已恢复')
      releaseVisible.value = false
      await loadList()
    } else {
      message.error(res.data.message || '恢复失败')
    }
  } catch {
    message.error('恢复失败')
  } finally {
    submitting.value = false
  }
}

const showHistory = async (record: API.ModerationResourceVO) => {
  if (!record.resourceId) return
  try {
    const res = await historyUsingGet({
      resourceType: record.resourceType ?? 'picture',
      resourceId: record.resourceId,
    })
    if (res.data.code === 0) {
      history.value = res.data.data ?? []
      historyVisible.value = true
    } else {
      message.error(res.data.message || '加载处置历史失败')
    }
  } catch {
    message.error('加载处置历史失败')
  }
}

onMounted(() => {
  void loadList()
})
</script>

<style scoped lang="less">
.mod-page {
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

.mod-ribbon {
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
    opacity: 0.68;
  }
}

.mod-page.is-dark .mod-ribbon img {
  opacity: 0.5;
}

.mod-shell {
  position: relative;
  z-index: 1;
  max-width: 1080px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-20);
}

.mod-header {
  display: flex;
  align-items: flex-start;
  gap: var(--vs-space-16);
}

.mod-header__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: var(--vs-radius-md);
  background: var(--vs-accent-soft);
  border: 1px solid color-mix(in oklab, var(--vs-accent) 24%, transparent);
  color: var(--vs-accent);
}

.mod-title {
  margin: 0 0 6px;
  font-size: var(--vs-text-page-title);
  line-height: var(--vs-leading-page-title);
  font-weight: var(--vs-weight-semibold);
  letter-spacing: -0.02em;
  color: var(--vs-ink);
}

.mod-subtitle {
  margin: 0;
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  color: var(--vs-ink-muted);
}

.mod-card {
  padding: var(--vs-space-24);
  border-radius: var(--vs-radius-xl);
}

.mod-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vs-space-12);
  margin-bottom: var(--vs-space-16);
}

.mod-card__title-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mod-card__title {
  margin: 0 0 var(--vs-space-16);
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.mod-card__head .mod-card__title {
  margin-bottom: 0;
}

.mod-count {
  padding: 2px 10px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-raised);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  font-variant-numeric: tabular-nums;
}

.mod-refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 14px;
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  color: var(--vs-ink);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  box-shadow: var(--vs-chip-shadow);
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--vs-chip-bg-hover);
    color: var(--vs-accent);
  }
}

.mod-spin {
  animation: mod-rotate 0.8s linear infinite;
}

@keyframes mod-rotate {
  to {
    transform: rotate(360deg);
  }
}

/* ========== 隔离表单 ========== */
.mod-form {
  display: grid;
  grid-template-columns: 160px 200px minmax(240px, 1fr) auto;
  gap: var(--vs-space-16);
  align-items: start;
}

.mod-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.mod-field--submit {
  padding-top: 24px;
}

.mod-label {
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink-muted);
}

.mod-control {
  width: 100%;
}

/* ========== 列表与空态 ========== */
.mod-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-8);
  padding: var(--vs-space-32) var(--vs-space-16);
  color: var(--vs-ink-muted);

  p {
    margin: 0;
    font-size: var(--vs-text-body);
  }
}

.mod-empty-inline {
  margin: 0;
  font-size: var(--vs-text-body);
  color: var(--vs-ink-muted);
}

.mod-record-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-12);
}

.mod-record-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--vs-space-12) var(--vs-space-16);
  padding: var(--vs-space-16);
  border-radius: var(--vs-radius-lg);
  background: color-mix(in oklab, var(--vs-raised) 62%, transparent);
  border: 1px solid var(--vs-rule);
}

.mod-record-main {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  min-width: 240px;
}

.mod-record-type {
  font-size: var(--vs-text-body);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.mod-record-id {
  font-family: var(--vs-font-mono);
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
  font-variant-numeric: tabular-nums;
}

.mod-record-name {
  font-size: var(--vs-text-body);
  color: var(--vs-ink-muted);
}

.mod-record-status {
  padding: 2px 10px;
  border-radius: var(--vs-radius-pill);
  background: color-mix(in oklab, var(--vs-danger) 14%, transparent);
  color: var(--vs-danger);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
}

.mod-record-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 220px;
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  color: var(--vs-ink-muted);
}

.mod-record-actions {
  display: flex;
  align-items: center;
  gap: var(--vs-space-8);
  margin-left: auto;
}

/* ========== 弹窗内容 ========== */
.mod-modal-target {
  margin: 0 0 6px;
  font-size: var(--vs-text-body);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.mod-modal-hint {
  margin: 0 0 var(--vs-space-12);
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

.mod-modal-label {
  display: block;
  margin-bottom: 6px;
}

.mod-history-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mod-history-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px var(--vs-space-16);
  border-radius: var(--vs-radius-md);
  background: color-mix(in oklab, var(--vs-raised) 65%, transparent);
  border: 1px solid var(--vs-rule);
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

.mod-history-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.mod-history-status {
  font-size: var(--vs-text-body);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.mod-history-time {
  font-family: var(--vs-font-mono);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 900px) {
  .mod-form {
    grid-template-columns: 1fr 1fr;
  }

  .mod-field--reason,
  .mod-field--submit {
    grid-column: 1 / -1;
    padding-top: 0;
  }
}

@media (max-width: 640px) {
  .mod-page {
    padding: calc(var(--shell-header-offset, 72px) + var(--vs-space-16)) var(--vs-space-16)
      var(--vs-space-48);
  }

  .mod-card {
    padding: var(--vs-space-16);
    border-radius: var(--vs-radius-lg);
  }

  .mod-form {
    grid-template-columns: 1fr;
  }
}
</style>
