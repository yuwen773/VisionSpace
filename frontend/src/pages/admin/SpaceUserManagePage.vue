<template>
  <div id="spaceUserManagePage" class="sum-page" :class="{ 'is-dark': currentTheme === 'aurora' }">
    <div class="sum-ribbon" aria-hidden="true">
      <img
        :src="ribbonAsset.src"
        alt=""
        :width="ribbonAsset.width"
        :height="ribbonAsset.height"
        decoding="async"
      />
    </div>

    <div class="sum-shell">
      <!-- 顶部栏 -->
      <header class="sum-header">
        <div class="sum-header__left">
          <button type="button" class="sum-back vs-focus-ring" @click="goBack">
            <ArrowLeft :size="16" aria-hidden="true" />
            <span>返回</span>
          </button>

          <div class="sum-title-group">
            <h1 class="sum-title">空间成员管理</h1>
            <span class="sum-count-pill">
              <Users :size="13" aria-hidden="true" />
              <span>共 {{ dataList.length }} 位成员</span>
            </span>
          </div>
        </div>

        <div class="sum-search">
          <Search :size="16" class="sum-search__icon" aria-hidden="true" />
          <input
            v-model="searchKeyword"
            type="search"
            class="sum-search__input vs-focus-ring"
            placeholder="搜索用户名、账号或 ID"
            aria-label="搜索空间成员"
          />
        </div>
      </header>

      <!-- 添加成员卡片 -->
      <section class="sum-card vs-glass vs-glass-g2 vs-shadow-1" aria-labelledby="sum-add-title">
        <header class="sum-card__head">
          <span class="sum-card__icon" aria-hidden="true">
            <UserPlus :size="17" />
          </span>
          <h2 id="sum-add-title" class="sum-card__title">添加成员</h2>
        </header>

        <form class="sum-add-form" @submit.prevent="handleSubmit">
          <div class="sum-field">
            <label for="sum-user-id" class="sum-label">用户 ID</label>
            <a-input
              id="sum-user-id"
              v-model:value="formData.userId"
              placeholder="输入用户 ID"
              allow-clear
              class="sum-input"
            />
          </div>

          <div class="sum-field">
            <label for="sum-role" class="sum-label">空间角色</label>
            <a-select
              id="sum-role"
              v-model:value="formData.spaceRole"
              :options="SPACE_ROLE_OPTIONS"
              placeholder="选择角色"
              class="sum-select"
            />
          </div>

          <button type="submit" class="sum-submit-btn vs-focus-ring" :disabled="submitLoading">
            <UserPlus :size="16" aria-hidden="true" />
            <span>{{ submitLoading ? '添加中…' : '添加成员' }}</span>
          </button>
        </form>
      </section>

      <!-- 成员列表卡片 -->
      <section class="sum-table-card vs-glass vs-glass-g2 vs-shadow-2">
        <div class="sum-table-scroll" tabindex="0" role="region" aria-label="空间成员列表">
          <a-table
            :columns="columns"
            :data-source="filteredDataList"
            :loading="loading"
            :pagination="paginationConfig"
            :rowKey="(record: API.SpaceUserVO) => record.id"
            class="sum-table"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.dataIndex === 'userInfo'">
                <div class="sum-user">
                  <a-avatar :src="record.user?.userAvatar" :size="40" class="sum-avatar">
                    <template #icon><UserOutlined /></template>
                  </a-avatar>
                  <div class="sum-user__meta">
                    <div class="sum-user__name">{{ record.user?.userName || '未知用户' }}</div>
                    <div class="sum-user__account">
                      @{{ record.user?.userAccount || record.userId }}
                    </div>
                  </div>
                </div>
              </template>

              <template v-else-if="column.dataIndex === 'spaceRole'">
                <div class="sum-role-cell">
                  <a-select
                    v-model:value="record.spaceRole"
                    :options="SPACE_ROLE_OPTIONS"
                    :loading="roleEditLoading"
                    class="sum-role-select"
                    @change="(value: string) => editSpaceRole(value, record)"
                  />
                  <span class="sum-role-badge" :class="`is-${record.spaceRole}`">
                    <Crown v-if="record.spaceRole === 'admin'" :size="12" aria-hidden="true" />
                    <Pencil
                      v-else-if="record.spaceRole === 'editor'"
                      :size="12"
                      aria-hidden="true"
                    />
                    <Eye v-else :size="12" aria-hidden="true" />
                    <span>{{ SPACE_ROLE_MAP[record.spaceRole] || record.spaceRole }}</span>
                  </span>
                </div>
              </template>

              <template v-else-if="column.dataIndex === 'permissions'">
                <div class="sum-perms">
                  <a-tooltip
                    v-for="perm in getPermissionsForRole(record.spaceRole)"
                    :key="perm"
                    :title="PERMISSION_MAP[perm] || perm"
                  >
                    <span class="sum-perm-tag" :class="`is-${perm.split(':')[1]}`">
                      {{ PERMISSION_TAG_MAP[perm] || perm.split(':')[1] }}
                    </span>
                  </a-tooltip>
                </div>
              </template>

              <template v-else-if="column.dataIndex === 'createTime'">
                <span class="sum-time">
                  {{ dayjs(record.createTime).format('YYYY-MM-DD HH:mm') }}
                </span>
              </template>

              <template v-else-if="column.key === 'action'">
                <a-popconfirm
                  title="确定要移除此成员吗？"
                  ok-text="移除"
                  cancel-text="取消"
                  placement="topRight"
                  @confirm="doDelete(record.id)"
                >
                  <button
                    type="button"
                    class="sum-remove-btn vs-focus-ring"
                    :aria-label="`移除成员 ${record.user?.userName || record.userId}`"
                    title="移除成员"
                  >
                    <UserMinus :size="15" aria-hidden="true" />
                  </button>
                </a-popconfirm>
              </template>
            </template>
          </a-table>
        </div>
      </section>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { useRouter } from 'vue-router'
import { UserOutlined } from '@ant-design/icons-vue'
import { ArrowLeft, Crown, Eye, Pencil, Search, UserMinus, UserPlus, Users } from 'lucide-vue-next'
import dayjs from 'dayjs'
import { SPACE_ROLE_OPTIONS, SPACE_ROLE_MAP } from '@/constants/space.ts'
import {
  addSpaceUserUsingPost,
  deleteSpaceUserUsingPost,
  editSpaceUserUsingPost,
  listSpaceUserUsingPost,
} from '@/api/spaceUserController.ts'
import { toId } from '@/utils'
import { useTheme } from '@/composables/useTheme'
import { DS3_OPTICAL_RIBBON } from '@/assets/ds3/brandMedia'

const PERMISSION_MAP: Record<string, string> = {
  'spaceUser:manage': '成员管理',
  'picture:view': '图片查看',
  'picture:upload': '图片上传',
  'picture:edit': '图片编辑',
  'picture:delete': '图片删除',
}

const PERMISSION_TAG_MAP: Record<string, string> = {
  'spaceUser:manage': '管理',
  'picture:view': '查看',
  'picture:upload': '上传',
  'picture:edit': '编辑',
  'picture:delete': '删除',
}

const ROLE_PERMISSIONS: Record<string, string[]> = {
  viewer: ['picture:view'],
  editor: ['picture:view', 'picture:upload', 'picture:edit'],
  admin: ['spaceUser:manage', 'picture:view', 'picture:upload', 'picture:edit', 'picture:delete'],
}

interface Props {
  spaceId: string
}

const props = defineProps<Props>()
const router = useRouter()
const { currentTheme } = useTheme()

const ribbonAsset = computed(() =>
  currentTheme.value === 'aurora' ? DS3_OPTICAL_RIBBON.dark : DS3_OPTICAL_RIBBON.light,
)

const columns = [
  { title: '成员', dataIndex: 'userInfo', width: 260 },
  { title: '角色', dataIndex: 'spaceRole', width: 220 },
  { title: '权限', dataIndex: 'permissions', width: 280 },
  { title: '加入时间', dataIndex: 'createTime', width: 160 },
  { title: '操作', key: 'action', width: 84 },
]

const dataList = ref<API.SpaceUserVO[]>([])
const loading = ref(false)
const submitLoading = ref(false)
const roleEditLoading = ref(false)
const searchKeyword = ref('')
const formData = reactive<API.SpaceUserAddRequest & { spaceRole?: string }>({
  userId: undefined,
  spaceRole: 'viewer',
})

const searchParams = ref({
  current: 1,
  pageSize: 20,
})

const paginationConfig = computed(() => ({
  current: searchParams.value.current,
  pageSize: searchParams.value.pageSize,
  total: filteredDataList.value.length,
  showSizeChanger: true,
  position: ['bottomCenter'] as const,
  showTotal: (total: number) => `共 ${total} 位成员`,
  onChange: (page: number, pageSize: number) => {
    searchParams.value.current = page
    searchParams.value.pageSize = pageSize
  },
}))

const getPermissionsForRole = (role: string | undefined) => {
  if (!role) return []
  return ROLE_PERMISSIONS[role] || []
}

const filteredDataList = computed(() => {
  if (!searchKeyword.value.trim()) return dataList.value
  const keyword = searchKeyword.value.trim().toLowerCase()
  return dataList.value.filter((item) => {
    const userName = item.user?.userName?.toLowerCase() || ''
    const userAccount = item.user?.userAccount?.toLowerCase() || ''
    const userId = String(item.userId || '')
    return userName.includes(keyword) || userAccount.includes(keyword) || userId.includes(keyword)
  })
})

const fetchData = async () => {
  if (!props.spaceId) return
  loading.value = true
  try {
    const res = await listSpaceUserUsingPost({ spaceId: toId(props.spaceId) })
    if (res.data.code === 0) {
      dataList.value = res.data.data ?? []
    } else {
      message.error('获取数据失败：' + res.data.message)
    }
  } catch {
    message.error('获取成员列表失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void fetchData()
})

const handleSubmit = async () => {
  const spaceId = props.spaceId
  if (!spaceId) return
  if (!formData.userId) {
    message.warning('请输入用户 ID')
    return
  }
  submitLoading.value = true
  try {
    const res = await addSpaceUserUsingPost({
      ...formData,
      spaceId: toId(spaceId),
    })
    if (res.data.code === 0) {
      message.success('成员添加成功')
      Object.assign(formData, { userId: undefined, spaceRole: 'viewer' })
      await fetchData()
    } else {
      message.error('添加失败：' + res.data.message)
    }
  } catch {
    message.error('添加失败')
  } finally {
    submitLoading.value = false
  }
}

const editSpaceRole = async (value: string, record: API.SpaceUserVO) => {
  roleEditLoading.value = true
  try {
    const res = await editSpaceUserUsingPost({
      id: record.id,
      spaceRole: value,
    })
    if (res.data.code === 0) {
      message.success('角色修改成功')
    } else {
      message.error('修改失败：' + res.data.message)
      await fetchData()
    }
  } catch {
    message.error('修改失败')
    await fetchData()
  } finally {
    roleEditLoading.value = false
  }
}

const doDelete = async (id: number | undefined) => {
  if (!id) return
  try {
    const res = await deleteSpaceUserUsingPost({ id })
    if (res.data.code === 0) {
      message.success('成员已移除')
      await fetchData()
    } else {
      message.error('移除失败：' + res.data.message)
    }
  } catch {
    message.error('移除失败')
  }
}

const goBack = () => {
  router.back()
}
</script>

<style scoped lang="less">
.sum-page {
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

.sum-ribbon {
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
    opacity: 0.7;
  }
}

.sum-page.is-dark .sum-ribbon img {
  opacity: 0.52;
}

.sum-shell {
  position: relative;
  z-index: 1;
  max-width: 1280px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-20);
}

/* ========== 顶部栏 ========== */
.sum-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vs-space-16);
  flex-wrap: wrap;
}

.sum-header__left {
  display: flex;
  align-items: center;
  gap: var(--vs-space-16);
  flex-wrap: wrap;
}

.sum-back {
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

  &:hover {
    background: var(--vs-chip-bg-hover);
    border-color: color-mix(in oklab, var(--vs-accent) 32%, transparent);
    color: var(--vs-accent);
  }
}

.sum-title-group {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  flex-wrap: wrap;
}

.sum-title {
  margin: 0;
  font-size: var(--vs-text-page-title);
  line-height: var(--vs-leading-page-title);
  font-weight: var(--vs-weight-semibold);
  letter-spacing: -0.02em;
  color: var(--vs-ink);
}

.sum-count-pill {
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
  font-variant-numeric: tabular-nums;
}

.sum-search {
  position: relative;
  width: 260px;
}

.sum-search__icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--vs-ink-muted);
  pointer-events: none;
}

.sum-search__input {
  width: 100%;
  height: 40px;
  padding: 0 14px 0 38px;
  border: 1px solid var(--vs-input-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-input-bg);
  color: var(--vs-ink);
  font-size: var(--vs-text-body);
  box-shadow: var(--vs-input-shadow);

  &::placeholder {
    color: var(--vs-ink-placeholder);
  }

  &:focus {
    border-color: var(--vs-accent);
    background: var(--vs-surface);
    box-shadow: 0 0 0 3px var(--vs-focus-halo);
  }
}

/* ========== 添加成员卡片 ========== */
.sum-card {
  padding: var(--vs-space-20) var(--vs-space-24);
  border-radius: var(--vs-radius-xl);
}

.sum-card__head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: var(--vs-space-16);
}

.sum-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--vs-radius-sm);
  background: var(--vs-accent-soft);
  color: var(--vs-accent);
}

.sum-card__title {
  margin: 0;
  font-size: var(--vs-text-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.sum-add-form {
  display: flex;
  align-items: flex-end;
  gap: var(--vs-space-16);
  flex-wrap: wrap;
}

.sum-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sum-label {
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink-muted);
}

.sum-input {
  width: 220px;
}

.sum-select {
  width: 150px;
}

.sum-submit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: var(--vs-control-height-button);
  padding: 0 var(--vs-space-20);
  border: 0;
  border-radius: var(--vs-radius-md);
  background: var(--vs-cta-bg);
  color: var(--vs-ink-on-accent);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  box-shadow: var(--vs-cta-shadow);
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--vs-cta-bg-hover);
  }

  &:disabled {
    background: var(--vs-raised);
    color: var(--vs-ink-disabled);
    box-shadow: none;
    cursor: not-allowed;
  }
}

/* ========== 表格卡片 ========== */
.sum-table-card {
  border-radius: var(--vs-radius-xl);
  overflow: hidden;
}

.sum-table-scroll {
  overflow-x: auto;
}

.sum-table {
  :deep(.ant-table) {
    background: transparent !important;
    color: var(--vs-ink) !important;
  }

  :deep(.ant-table-thead > tr > th) {
    background: color-mix(in oklab, var(--vs-raised) 76%, transparent) !important;
    border-bottom: 1px solid var(--vs-rule) !important;
    color: var(--vs-ink-muted) !important;
    font-size: var(--vs-text-caption);
    font-weight: var(--vs-weight-semibold);
    padding: 14px 18px !important;
  }

  :deep(.ant-table-tbody > tr > td) {
    background: transparent !important;
    border-bottom: 1px solid var(--vs-rule) !important;
    color: var(--vs-ink) !important;
    padding: 14px 18px !important;
  }

  :deep(.ant-table-tbody > tr:hover > td) {
    background: color-mix(in oklab, var(--vs-raised) 55%, transparent) !important;
  }

  :deep(.ant-table-placeholder) {
    background: transparent !important;
    color: var(--vs-ink-muted) !important;
  }

  :deep(.ant-pagination) {
    margin: 0 !important;
    padding: 16px !important;

    .ant-pagination-total-text {
      color: var(--vs-ink-muted) !important;
    }

    .ant-pagination-item {
      background: var(--vs-chip-bg) !important;
      border-color: var(--vs-chip-border) !important;

      a {
        color: var(--vs-ink) !important;
      }

      &.ant-pagination-item-active {
        background: var(--vs-accent-soft) !important;
        border-color: color-mix(in oklab, var(--vs-accent) 40%, transparent) !important;

        a {
          color: var(--vs-accent) !important;
        }
      }
    }

    .ant-pagination-prev .ant-pagination-item-link,
    .ant-pagination-next .ant-pagination-item-link {
      background: var(--vs-chip-bg) !important;
      border-color: var(--vs-chip-border) !important;
      color: var(--vs-ink) !important;
    }
  }
}

.sum-user {
  display: flex;
  align-items: center;
  gap: 12px;
}

.sum-avatar {
  flex-shrink: 0;
  border: 1px solid var(--vs-rule);
}

.sum-user__meta {
  min-width: 0;
}

.sum-user__name {
  font-size: var(--vs-text-body);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sum-user__account {
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sum-role-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sum-role-select {
  width: 112px;
}

.sum-role-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: var(--vs-radius-pill);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  white-space: nowrap;

  &.is-admin {
    background: var(--vs-accent-soft);
    color: var(--vs-accent);
  }

  &.is-editor {
    background: color-mix(in oklab, var(--vs-success) 14%, transparent);
    color: var(--vs-success);
  }

  &.is-viewer {
    background: var(--vs-raised);
    color: var(--vs-ink-muted);
  }
}

.sum-perms {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.sum-perm-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: var(--vs-radius-xs);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  background: var(--vs-raised);
  color: var(--vs-ink-muted);

  &.is-manage {
    background: var(--vs-accent-soft);
    color: var(--vs-accent);
  }

  &.is-upload {
    background: color-mix(in oklab, var(--vs-success) 14%, transparent);
    color: var(--vs-success);
  }

  &.is-edit {
    background: color-mix(in oklab, var(--vs-info) 14%, transparent);
    color: var(--vs-info);
  }

  &.is-delete {
    background: color-mix(in oklab, var(--vs-danger) 14%, transparent);
    color: var(--vs-danger);
  }
}

.sum-time {
  font-family: var(--vs-font-mono);
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
  font-variant-numeric: tabular-nums;
}

.sum-remove-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-sm);
  background: var(--vs-chip-bg);
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);

  &:hover {
    background: color-mix(in oklab, var(--vs-danger) 12%, transparent);
    border-color: color-mix(in oklab, var(--vs-danger) 36%, transparent);
    color: var(--vs-danger);
  }
}

@media (max-width: 768px) {
  .sum-page {
    padding: calc(var(--shell-header-offset, 72px) + var(--vs-space-16)) var(--vs-space-16)
      var(--vs-space-48);
  }

  .sum-search {
    width: 100%;
  }

  .sum-input,
  .sum-select,
  .sum-submit-btn {
    width: 100%;
  }

  .sum-field {
    width: 100%;
  }
}
</style>
