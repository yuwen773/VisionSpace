<template>
  <section class="team-panel vs-glass vs-glass-g2 vs-shadow-1" aria-labelledby="team-members-title">
    <div class="team-panel__head">
      <h2 id="team-members-title" class="team-panel__title">
        成员
        <span class="team-panel__count">{{ members.length }}</span>
      </h2>
      <p class="team-panel__note">成员按账号添加，只有平台管理员能按账号检索用户。</p>
    </div>

    <p v-if="loading && !members.length" class="team-panel__state" role="status">正在加载成员…</p>

    <div v-else-if="error" class="team-panel__state team-panel__state--error" role="alert">
      <span>{{ error }}</span>
      <button type="button" class="team-link vs-focus-ring" @click="$emit('retry')">重试</button>
    </div>

    <p v-else-if="!members.length" class="team-panel__state" role="status">
      这个团队还没有其他成员。
    </p>

    <ul v-else class="member-list">
      <li v-for="member in members" :key="member.id" class="member-row">
        <span class="member-avatar" aria-hidden="true">
          <img v-if="member.user?.userAvatar" :src="contentSrc(member.user.userAvatar)" alt="" />
          <span v-else>{{ initialOf(member) }}</span>
        </span>

        <div class="member-id">
          <p class="member-name">
            {{ displayName(member) }}
            <span v-if="isOwner(member)" class="member-badge">创建者</span>
            <span v-else-if="isSelf(member)" class="member-badge member-badge--self">我</span>
          </p>
          <p class="member-account">@{{ member.user?.userAccount || '未知账号' }}</p>
        </div>

        <div v-if="pendingRemoveId === member.id" class="member-confirm" role="alert">
          <span>确认移除？</span>
          <button
            type="button"
            class="team-link team-link--danger vs-focus-ring"
            :disabled="busy"
            @click="confirmRemove(member)"
          >
            确认
          </button>
          <button
            type="button"
            class="team-link vs-focus-ring"
            @click="pendingRemoveId = undefined"
          >
            取消
          </button>
        </div>

        <template v-else>
          <div class="member-controls">
            <label class="member-role">
              <span class="team-visually-hidden">{{ displayName(member) }} 的角色</span>
              <select
                :value="member.spaceRole"
                :disabled="!canManage || isOwner(member) || busy"
                @change="onRoleChange(member, $event)"
              >
                <option
                  v-for="option in SPACE_ROLE_OPTIONS"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </option>
              </select>
            </label>

            <button
              type="button"
              class="team-icon-btn vs-focus-ring"
              :aria-label="`移除 ${displayName(member)}`"
              :disabled="!canManage || isOwner(member) || isSelf(member) || busy"
              @click="pendingRemoveId = member.id"
            >
              <UserMinus :size="16" aria-hidden="true" />
            </button>
          </div>
        </template>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { UserMinus } from 'lucide-vue-next'
import { SPACE_ROLE_OPTIONS, SPACE_ROLE_MAP } from '@/constants/space'
import { contentSrc } from '@/utils'

const props = withDefaults(
  defineProps<{
    members: API.SpaceUserVO[]
    ownerUserId?: string | number
    currentUserId?: string | number
    canManage?: boolean
    loading?: boolean
    error?: string
    busy?: boolean
  }>(),
  {
    ownerUserId: '',
    currentUserId: '',
    canManage: false,
    loading: false,
    error: '',
    busy: false,
  },
)

const emit = defineEmits<{
  (e: 'update-role', member: API.SpaceUserVO, role: string): void
  (e: 'remove', member: API.SpaceUserVO): void
  (e: 'retry'): void
}>()

const pendingRemoveId = ref<number | undefined>()

const displayName = (member: API.SpaceUserVO) =>
  member.user?.userName || member.user?.userAccount || '未命名成员'

const initialOf = (member: API.SpaceUserVO) => displayName(member).slice(0, 1).toUpperCase()

const sameUser = (a?: string | number, b?: string | number) =>
  a !== undefined && a !== null && b !== undefined && b !== null && String(a) === String(b)

const isOwner = (member: API.SpaceUserVO) => sameUser(member.userId, props.ownerUserId)
const isSelf = (member: API.SpaceUserVO) => sameUser(member.userId, props.currentUserId)

const onRoleChange = (member: API.SpaceUserVO, event: Event) => {
  const select = event.target as HTMLSelectElement
  const role = select.value
  if (!role || role === member.spaceRole) return
  emit('update-role', member, role)
  // 后端失败时父组件会重新拉列表；先把控件退回真实值，避免显示未生效的角色
  select.value = member.spaceRole || 'viewer'
  if (!SPACE_ROLE_MAP[role]) select.value = 'viewer'
}

const confirmRemove = (member: API.SpaceUserVO) => {
  pendingRemoveId.value = undefined
  emit('remove', member)
}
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
  display: inline-flex;
  align-items: baseline;
  gap: var(--vs-space-8);
  margin: 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
}

.team-panel__count {
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  font-weight: var(--vs-weight-regular);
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

.team-panel__state {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  margin: var(--vs-space-24) 0 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
}

.team-panel__state--error {
  color: var(--vs-danger);
}

.team-link {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--vs-accent);
  font-family: var(--vs-font-sans);
  font-size: inherit;
  line-height: inherit;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.team-link--danger {
  color: var(--vs-danger);
}

.team-link:disabled {
  color: var(--vs-ink-muted);
  cursor: not-allowed;
}

.member-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.member-row {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--vs-space-16);
  padding: var(--vs-space-12) 0;
  border-bottom: 1px solid var(--vs-rule);
}

.member-controls {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
}

.member-avatar {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  overflow: hidden;
  border-radius: 50%;
  background-color: var(--vs-raised);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
}

.member-avatar img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.member-id {
  min-width: 0;
}

.member-name {
  display: flex;
  align-items: center;
  gap: var(--vs-space-8);
  margin: 0;
  overflow: hidden;
  color: var(--vs-ink);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  font-weight: var(--vs-weight-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.member-badge {
  flex: none;
  padding: 2px 9px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-weight: var(--vs-weight-medium);
}

.member-badge--self {
  background: var(--vs-raised);
  color: var(--vs-ink-muted);
}

.member-account {
  margin: 0;
  overflow: hidden;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.member-role select {
  height: 36px;
  padding: 0 var(--vs-space-12);
  border: 1px solid var(--vs-input-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-input-bg);
  box-shadow: var(--vs-input-shadow);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  cursor: pointer;
}

.member-role select:disabled {
  color: var(--vs-ink-muted);
  cursor: default;
}

.member-confirm {
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-12);
  color: var(--vs-ink);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

.team-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.team-icon-btn:hover:not(:disabled) {
  background-color: var(--vs-raised);
}

.team-icon-btn:disabled {
  color: var(--vs-rule);
  cursor: not-allowed;
}

.team-visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 767px) {
  .team-panel__note {
    flex-basis: 100%;
    text-align: left;
  }

  .member-row {
    grid-template-columns: 40px minmax(0, 1fr);
    row-gap: var(--vs-space-8);
  }

  .member-controls,
  .member-confirm {
    grid-column: 2;
  }

  .member-role select {
    height: var(--vs-touch-target);
  }

  .team-icon-btn {
    width: var(--vs-touch-target);
    height: var(--vs-touch-target);
  }

  .team-link {
    display: inline-flex;
    align-items: center;
    min-height: var(--vs-touch-target);
  }
}
</style>
