<template>
  <header class="team-head">
    <div class="team-head__main">
      <div class="team-cover" :class="{ 'is-empty': !coverSrc }">
        <img v-if="coverSrc" :src="coverSrc" alt="" aria-hidden="true" />
        <Users v-else :size="28" aria-hidden="true" />
      </div>

      <div class="team-identity">
        <div class="team-title-row">
          <h1 class="team-name">{{ space.spaceName || '团队空间' }}</h1>

          <a-dropdown
            v-if="teams.length > 1"
            v-model:open="switchOpen"
            placement="bottomLeft"
            :trigger="['click']"
            :overlay-style="{ paddingTop: '6px' }"
          >
            <button
              ref="switchTriggerRef"
              type="button"
              class="team-switch vs-focus-ring"
              aria-label="切换团队空间"
              aria-haspopup="menu"
              :aria-expanded="switchOpen"
              @keydown.esc="switchOpen = false"
            >
              <ChevronDown :size="18" aria-hidden="true" />
            </button>
            <template #overlay>
              <a-menu
                :items="teamMenuItems"
                class="vs-shell-menu"
                :selected-keys="[String(space.id ?? '')]"
                @click="onSwitchTeam"
              />
            </template>
          </a-dropdown>
        </div>

        <p class="team-meta">
          <template v-if="memberCount !== null">{{ memberCount }} 位成员 · </template>
          {{ pictureTotal }} 张作品 ·
          <span class="team-meta__nowrap"
            >{{ formatSize(space.totalSize || 0) }} / {{ formatSize(space.maxSize || 0) }}</span
          >
        </p>
        <p v-if="space.user?.userName" class="team-owner">创建者 {{ space.user.userName }}</p>
      </div>
    </div>

    <div class="team-head__side">
      <button
        v-if="memberCount !== null"
        type="button"
        class="team-avatars vs-focus-ring"
        :aria-label="`查看成员，共 ${memberCount} 位`"
        title="查看成员"
        @click="$emit('open-members')"
      >
        <span
          v-for="member in visibleMembers"
          :key="member.id"
          class="team-avatar"
          :title="member.user?.userName || member.user?.userAccount || '成员'"
        >
          <img
            v-if="member.user?.userAvatar"
            :src="contentSrc(member.user.userAvatar)"
            alt=""
            aria-hidden="true"
          />
          <span v-else aria-hidden="true">{{ initialOf(member) }}</span>
        </span>
        <span v-if="extraMembers > 0" class="team-avatar team-avatar--more">
          +{{ extraMembers }}
        </span>
      </button>

      <button
        v-if="canUpload"
        type="button"
        class="team-btn team-btn--accent vs-focus-ring"
        @click="$emit('upload')"
      >
        <Upload :size="16" aria-hidden="true" />
        <span>上传图片</span>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { MenuProps } from 'ant-design-vue'
import { ChevronDown, Upload, Users } from 'lucide-vue-next'
import { contentSrc, formatSize } from '@/utils'

interface Props {
  space: API.SpaceVO
  /** 当前空间的最新一张作品，用作封面；没有作品时退化为图标 */
  coverSrc?: string
  /** 可读的成员数；管理权限拿不到成员列表时为 null，不画头像组 */
  memberCount?: number | null
  members?: API.SpaceUserVO[]
  teams?: API.SpaceUserVO[]
  canUpload?: boolean
  pictureTotal?: number
}

const props = withDefaults(defineProps<Props>(), {
  coverSrc: '',
  memberCount: null,
  members: () => [],
  teams: () => [],
  canUpload: false,
  pictureTotal: 0,
})

const emit = defineEmits<{
  (e: 'switch-team', id: string): void
  (e: 'open-members'): void
  (e: 'upload'): void
}>()

const switchOpen = ref(false)
const switchTriggerRef = ref<HTMLButtonElement>()

// 菜单关闭后把焦点还给触发按钮：antd 的 Dropdown 不会自己归还
watch(switchOpen, (open) => {
  if (!open) void nextTick(() => switchTriggerRef.value?.focus())
})

const teamMenuItems = computed<MenuProps['items']>(() =>
  props.teams
    .filter((team) => team.space?.id)
    .map((team) => ({
      key: String(team.space?.id),
      label: team.space?.spaceName || '未命名团队空间',
      disabled: String(team.space?.id) === String(props.space.id ?? ''),
    })),
)

const onSwitchTeam = ({ key }: { key: string }) => {
  switchOpen.value = false
  if (key !== String(props.space.id ?? '')) emit('switch-team', key)
}

const MAX_AVATARS = 5
const visibleMembers = computed(() => props.members.slice(0, MAX_AVATARS))
const extraMembers = computed(() => Math.max(0, (props.memberCount ?? 0) - MAX_AVATARS))

const initialOf = (member: API.SpaceUserVO) =>
  (member.user?.userName || member.user?.userAccount || '?').slice(0, 1).toUpperCase()
</script>

<style scoped>
.team-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--vs-space-24);
}

.team-head__main {
  display: flex;
  gap: var(--vs-space-20);
  min-width: 0;
}

.team-cover {
  display: grid;
  place-items: center;
  flex: none;
  width: 96px;
  height: 96px;
  overflow: hidden;
  border: 1px solid var(--vs-edge-border);
  border-radius: var(--vs-radius-xl);
  background-color: var(--vs-raised);
  box-shadow: var(--vs-shadow-s2);
  color: var(--vs-ink-muted);
}

.team-cover img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.team-identity {
  min-width: 0;
  padding-top: var(--vs-space-4);
}

.team-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--vs-space-8);
}

.team-name {
  margin: 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-page-title);
  line-height: var(--vs-leading-page-title);
  font-weight: var(--vs-weight-semibold);
  word-break: break-word;
}

.team-switch {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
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

.team-switch:hover {
  background-color: var(--vs-raised);
  color: var(--vs-ink);
}

.team-meta {
  margin: var(--vs-space-8) 0 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
}

/* 「2.75 MB / 500.00 MB」整体不折断，窄屏只在「·」处换行 */
.team-meta__nowrap {
  white-space: nowrap;
}

.team-owner {
  margin: var(--vs-space-4) 0 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

.team-head__side {
  display: flex;
  align-items: center;
  gap: var(--vs-space-16);
  flex: none;
  padding-top: var(--vs-space-8);
}

.team-avatars {
  display: inline-flex;
  align-items: center;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.team-avatar {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  margin-left: -10px;
  overflow: hidden;
  border: 2px solid var(--vs-surface);
  border-radius: 50%;
  background-color: var(--vs-raised);
  box-shadow: var(--vs-shadow-s1);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
}

.team-avatar:first-child {
  margin-left: 0;
}

.team-avatar img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.team-avatar--more {
  background-color: var(--vs-raised);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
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
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.team-btn:hover {
  border-color: color-mix(in oklab, var(--vs-accent) 34%, transparent);
  background: var(--vs-chip-bg-hover);
}

.team-btn--accent {
  border-color: transparent;
  background: var(--vs-cta-bg);
  color: var(--vs-ink-on-accent);
  box-shadow: var(--vs-cta-shadow);
}

.team-btn--accent:hover {
  border-color: transparent;
  background: var(--vs-cta-bg-hover);
}

@media (max-width: 767px) {
  .team-head {
    flex-direction: column;
    gap: var(--vs-space-16);
  }

  .team-cover {
    width: 72px;
    height: 72px;
  }

  .team-switch {
    width: var(--vs-touch-target);
    height: var(--vs-touch-target);
  }

  .team-head__side {
    width: 100%;
    justify-content: space-between;
    padding-top: 0;
  }

  .team-avatars {
    min-height: var(--vs-touch-target);
  }

  .team-btn {
    height: var(--vs-touch-target);
  }
}
</style>
