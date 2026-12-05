<template>
  <RecordSection
    title="会员权益"
    lede="会员资格与账号角色无关，只看到期时间。兑换成功后，到期时间会立即更新。"
  >
    <!-- 状态卡 -->
    <div class="vip-card" :class="{ 'is-vip': isVip }">
      <span class="vip-card__icon" aria-hidden="true">
        <Crown :size="22" />
      </span>
      <div class="vip-card__body">
        <p class="vip-card__status">{{ isVip ? 'VIP 会员' : '普通用户' }}</p>
        <p class="vip-card__meta">
          {{ isVip ? `有效至 ${formatExpire(vipExpireTime)}` : '还没有开通会员' }}
        </p>
      </div>
      <span class="vip-card__holder">{{ holderName }}</span>
    </div>

    <!-- 兑换 -->
    <div class="uc-subhead redeem-heading">
      <span>兑换会员</span>
    </div>

    <form class="redeem-form" @submit.prevent="onRedeem">
      <label class="uc-label" for="uc-vip-code">兑换码</label>
      <div class="redeem-row">
        <input
          id="uc-vip-code"
          v-model="vipCode"
          class="uc-field redeem-input"
          type="text"
          autocomplete="off"
          spellcheck="false"
          placeholder="输入兑换码"
          :maxlength="32"
          :disabled="redeeming"
        />
        <button
          type="submit"
          class="uc-btn uc-btn--accent vs-focus-ring"
          :disabled="redeeming || !vipCode.trim()"
        >
          {{ redeeming ? '兑换中…' : '兑换' }}
        </button>
      </div>
      <p class="uc-hint">兑换码由活动或运营方发放。</p>
      <p
        v-if="redeemMessage"
        class="uc-status"
        :class="redeemStatus === 'success' ? 'uc-status--ok' : 'uc-status--error'"
        role="status"
        aria-live="polite"
      >
        <CircleCheck v-if="redeemStatus === 'success'" :size="16" aria-hidden="true" />
        <CircleX v-else :size="16" aria-hidden="true" />
        {{ redeemMessage }}
      </p>
    </form>
  </RecordSection>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import { CircleCheck, CircleX, Crown } from 'lucide-vue-next'
import { exchangeVipUsingPost } from '@/api/userController.ts'
import { useLoginUserStore } from '@/stores/userLogin.ts'
import RecordSection from '@/components/user-center/RecordSection.vue'

const loginUserStore = useLoginUserStore()

// VIP 资格独立于 userRole：只看到期时间是否在将来
const vipExpireTime = computed(() => loginUserStore.loginUser?.vipExpireTime)
const isVip = computed(() => {
  if (!vipExpireTime.value) return false
  return dayjs(vipExpireTime.value).isAfter(dayjs())
})

const holderName = computed(
  () => loginUserStore.loginUser?.userName || loginUserStore.loginUser?.userAccount || '未命名',
)

const vipCode = ref('')
const redeeming = ref(false)
const redeemMessage = ref('')
const redeemStatus = ref<'success' | 'error'>('success')

function formatExpire(value?: string) {
  return value ? dayjs(value).format('YYYY 年 M 月 D 日') : ''
}

async function onRedeem() {
  const code = vipCode.value.trim()
  if (!code || redeeming.value) return
  redeeming.value = true
  redeemMessage.value = ''
  try {
    const res = await exchangeVipUsingPost({ vipCode: code })
    const result = res.data.data
    if (res.data.code === 0 && result?.status === 'success') {
      redeemStatus.value = 'success'
      redeemMessage.value = `兑换成功，会员有效至 ${formatExpire(result.vipExpireTime)}`
      vipCode.value = ''
      // 刷新登录态，页头徽标与到期时间立即反映新状态
      await loginUserStore.fetchUserLogin()
    } else if (result?.status === 'already_used') {
      redeemStatus.value = 'error'
      redeemMessage.value = '该兑换码已被使用'
    } else if (result?.status === 'invalid') {
      redeemStatus.value = 'error'
      redeemMessage.value = '兑换码无效或已失效'
    } else {
      redeemStatus.value = 'error'
      redeemMessage.value = res.data.message || '兑换失败，请稍后重试'
    }
  } catch {
    redeemStatus.value = 'error'
    redeemMessage.value = '兑换失败，请稍后重试'
  } finally {
    redeeming.value = false
  }
}
</script>

<style scoped>
.vip-card {
  display: flex;
  align-items: center;
  gap: var(--vs-space-16);
  padding: var(--vs-space-20) var(--vs-space-24);
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-lg);
  background: var(--vs-chip-bg);
  box-shadow: var(--vs-chip-shadow);
}

.vip-card.is-vip {
  border-color: color-mix(in oklab, var(--vs-accent) 36%, transparent);
  background: var(--vs-chip-selected-bg);
  box-shadow: var(--vs-chip-selected-shadow);
}

.vip-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: var(--vs-radius-md);
  background-color: var(--vs-raised);
  color: var(--vs-ink-muted);
}

.vip-card.is-vip .vip-card__icon {
  background: var(--vs-cta-bg);
  color: var(--vs-ink-on-accent);
  box-shadow: var(--vs-cta-shadow);
}

.vip-card__body {
  flex: 1;
  min-width: 0;
}

.vip-card__status {
  margin: 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
}

.vip-card__meta {
  margin: 2px 0 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
}

.vip-card__holder {
  flex: none;
  max-width: 40%;
  overflow: hidden;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 共享层的 `.uc-page .uc-subhead` 会把 margin 收成 0 0 16px，这里用双类名把上间距提回来 */
.uc-subhead.redeem-heading {
  margin-top: var(--vs-space-32);
}

.redeem-form {
  max-width: 480px;
}

.redeem-row {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
}

.redeem-input {
  flex: 1;
  min-width: 0;
}

@media (max-width: 520px) {
  .vip-card {
    padding: var(--vs-space-16);
  }

  .vip-card__holder {
    display: none;
  }
}
</style>
