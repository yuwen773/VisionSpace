<template>
  <section v-if="visible" class="grant-panel">
    <header class="panel-header">
      <h3 class="panel-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        访问授权
      </h3>
      <span class="panel-hint">授权只对当前资源生效，并且必须设置到期时间</span>
    </header>

    <!-- 授权列表 -->
    <div v-if="grants.length" class="grant-list">
      <div v-for="grant in grants" :key="grant.id" class="grant-item">
        <div class="grant-head">
          <span class="grantee-name">
            {{ grant.granteeUserName || `用户 ${grant.granteeUserId ?? '-'}` }}
          </span>
          <a-tag :color="statusColor(grant.status)">{{ grantStatusText(grant.status) }}</a-tag>
          <a-tag v-if="grant.status === 'ACTIVE' && grantExpiresSoon(grant)" color="orange">
            即将到期
          </a-tag>
        </div>
        <div class="grant-meta">
          <span>到期时间：{{ formatDateTime(grant.expiresTime) }}</span>
          <span v-if="grant.grantedByUserName">授权人：{{ grant.grantedByUserName }}</span>
          <span v-if="grant.reason">理由：{{ grant.reason }}</span>
          <span v-if="grant.status === 'REVOKED'">
            已于 {{ formatDateTime(grant.revokeTime) }} 撤销<template v-if="grant.revokeReason"
              >（{{ grant.revokeReason }}）</template
            >
          </span>
        </div>
        <a-button
          v-if="canManage && grant.status === 'ACTIVE'"
          size="small"
          danger
          class="revoke-btn"
          @click="openRevoke(grant)"
        >
          撤销
        </a-button>
      </div>
    </div>
    <p v-else class="grant-empty">暂无授权记录</p>

    <!-- 授予表单 -->
    <div v-if="canManage" class="grant-form">
      <a-input v-model:value="form.granteeUserId" placeholder="被授权用户 ID" class="form-field" />
      <a-input-number
        v-model:value="form.validityDays"
        :min="1"
        :max="GRANT_MAX_VALIDITY_DAYS"
        :precision="0"
        placeholder="有效天数"
        class="form-field"
      />
      <a-input
        v-model:value="form.reason"
        placeholder="授权理由（可选）"
        :maxlength="500"
        class="form-field reason"
      />
      <a-button type="primary" :loading="submitting" @click="doGrant">授予只读访问</a-button>
    </div>
    <p v-if="canManage" class="form-tip">
      有效期 {{ GRANT_MIN_VALIDITY_DAYS }}–{{ GRANT_MAX_VALIDITY_DAYS }} 天，默认
      {{ GRANT_DEFAULT_VALIDITY_DAYS }} 天；到期后自动失效。
    </p>

    <!-- 撤销确认 -->
    <a-modal
      v-model:open="revokeVisible"
      title="撤销授权"
      ok-text="确认撤销"
      cancel-text="取消"
      :ok-button-props="{ danger: true }"
      @ok="doRevoke"
    >
      <p class="revoke-target">
        即将撤销：{{
          revokeTarget?.granteeUserName || `用户 ${revokeTarget?.granteeUserId ?? '-'}`
        }}
      </p>
      <a-textarea
        v-model:value="revokeReason"
        :rows="3"
        :maxlength="500"
        placeholder="撤销理由（可选）"
      />
    </a-modal>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import {
  GRANT_DEFAULT_VALIDITY_DAYS,
  GRANT_MAX_VALIDITY_DAYS,
  canManageGrants,
  createGrantUsingPost,
  formatDateTime,
  grantExpiresSoon,
  grantExpiresTime,
  grantStatusText,
  listGrantsUsingGet,
  revokeGrantUsingPost,
} from '@/api-custom/resourceProtection'

/** 授权至少给一天，避免出现事实上的即时永久授权 */
const GRANT_MIN_VALIDITY_DAYS = 1

interface Props {
  /** 资源标识按字符串传递：雪花标识超出 JavaScript 安全整数范围，转成 number 会丢精度 */
  pictureId?: string
}

const props = defineProps<Props>()

const visible = ref(false)
const grants = ref<API.ResourceGrantVO[]>([])
const submitting = ref(false)
const revokeVisible = ref(false)
const revokeReason = ref('')
const revokeTarget = ref<API.ResourceGrantVO | null>(null)

/**
 * 管理入口由服务端给出的资格决定：个人资源看所有者，团队资源看团队管理员身份，
 * 平台管理身份本身不构成授权依据。角色不由前端猜测，避免与服务端规则漂移。
 */
const canManage = ref(false)

const form = reactive({
  granteeUserId: '' as string | undefined,
  validityDays: GRANT_DEFAULT_VALIDITY_DAYS as number | undefined,
  reason: '',
})

const statusColor = (status?: string) => {
  const map: Record<string, string> = { ACTIVE: 'green', REVOKED: 'red', EXPIRED: 'default' }
  return map[status ?? ''] ?? 'default'
}

const loadGrants = async () => {
  if (!props.pictureId) return
  try {
    const res = await listGrantsUsingGet({ pictureId: props.pictureId })
    if (res.data.code === 0) {
      visible.value = true
      grants.value = res.data.data?.grants ?? []
      canManage.value = canManageGrants(res.data.data)
    } else {
      // 没有授权查看资格：整个面板不出现，也不暴露资源授权信息
      visible.value = false
      grants.value = []
      canManage.value = false
    }
  } catch {
    visible.value = false
    grants.value = []
    canManage.value = false
  }
}

const doGrant = async () => {
  if (!props.pictureId) return
  const granteeUserId = (form.granteeUserId ?? '').trim()
  if (!/^\d+$/.test(granteeUserId) || Number(granteeUserId) <= 0) {
    message.warning('请填写被授权用户 ID')
    return
  }
  const days = form.validityDays ?? GRANT_DEFAULT_VALIDITY_DAYS
  submitting.value = true
  try {
    const res = await createGrantUsingPost({
      pictureId: props.pictureId,
      granteeUserId,
      expiresTime: grantExpiresTime(days).toISOString(),
      reason: form.reason || undefined,
    })
    if (res.data.code === 0) {
      message.success('已授予限时只读访问')
      form.granteeUserId = undefined
      form.validityDays = GRANT_DEFAULT_VALIDITY_DAYS
      form.reason = ''
      await loadGrants()
    } else {
      message.error(res.data.message || '授权失败')
    }
  } catch {
    message.error('授权失败')
  } finally {
    submitting.value = false
  }
}

const openRevoke = (grant: API.ResourceGrantVO) => {
  revokeTarget.value = grant
  revokeReason.value = ''
  revokeVisible.value = true
}

const doRevoke = async () => {
  const grantId = revokeTarget.value?.id
  if (!grantId) return
  submitting.value = true
  try {
    const res = await revokeGrantUsingPost({
      grantId,
      reason: revokeReason.value || undefined,
    })
    if (res.data.code === 0) {
      message.success('授权已撤销')
      revokeVisible.value = false
      await loadGrants()
    } else {
      message.error(res.data.message || '撤销失败')
    }
  } catch {
    message.error('撤销失败')
  } finally {
    submitting.value = false
  }
}

onMounted(loadGrants)
watch(() => props.pictureId, loadGrants)
</script>

<style scoped lang="less">
.grant-panel {
  margin-top: var(--vs-space-16);
  padding: var(--vs-space-16);
  background: color-mix(in oklab, var(--vs-surface) 58%, transparent);
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-lg);
}

.panel-header {
  display: flex;
  align-items: baseline;
  gap: var(--vs-space-8);
  flex-wrap: wrap;
  margin-bottom: var(--vs-space-12);
}

.panel-title {
  display: flex;
  align-items: center;
  gap: var(--vs-space-8);
  margin: 0;
  font-size: var(--vs-text-body);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);

  svg {
    width: 15px;
    height: 15px;
    color: var(--vs-accent);
  }
}

.panel-hint {
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

.grant-list {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-8);
}

.grant-item {
  display: flex;
  align-items: flex-start;
  gap: var(--vs-space-12);
  padding: var(--vs-space-12);
  background: var(--vs-chip-bg);
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-md);
}

.grant-head {
  display: flex;
  align-items: center;
  gap: var(--vs-space-8);
  flex-wrap: wrap;
  min-width: 140px;
}

.grantee-name {
  font-size: var(--vs-text-body);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.grant-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

.grant-empty {
  margin: 0 0 var(--vs-space-12);
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

.revoke-btn {
  flex-shrink: 0;
}

.grant-form {
  display: flex;
  flex-wrap: wrap;
  gap: var(--vs-space-8);
  margin-top: var(--vs-space-12);
}

.form-field {
  width: 140px;

  &.reason {
    flex: 1;
    min-width: 160px;
  }
}

.form-tip {
  margin: var(--vs-space-8) 0 0;
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

.revoke-target {
  margin-bottom: var(--vs-space-12);
  font-size: var(--vs-text-body);
  color: var(--vs-ink);
}
</style>
