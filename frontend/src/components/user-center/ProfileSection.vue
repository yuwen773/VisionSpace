<template>
  <RecordSection
    title="个人资料"
    lede="昵称与简介会显示在用户中心的资料区，可以随时修改；账号、身份和加入时间由系统记录。"
  >
    <div class="uc-subhead">
      <span>可编辑</span>
    </div>

    <div class="field-row">
      <span class="field-label">昵称</span>
      <div v-if="editingField !== 'userName'" class="field-display">
        <span class="field-value">{{ loginUser.userName || '还没有昵称' }}</span>
        <button
          type="button"
          class="uc-btn uc-btn--quiet vs-focus-ring"
          :aria-label="`编辑昵称，当前为 ${loginUser.userName || '空'}`"
          @click="startEdit('userName')"
        >
          编辑
        </button>
      </div>
      <div v-else class="field-edit">
        <label class="sr-only" for="uc-edit-userName">昵称</label>
        <input
          id="uc-edit-userName"
          ref="editInput"
          v-model="editForm.userName"
          class="uc-field"
          maxlength="40"
          autocomplete="nickname"
          @keydown.enter.prevent="saveField('userName')"
          @keydown.esc="cancelEdit"
        />
        <p class="uc-hint">最多 40 个字符，回车保存，Esc 取消。</p>
        <div class="uc-actions field-actions">
          <button
            type="button"
            class="uc-btn uc-btn--accent vs-focus-ring"
            :disabled="saving"
            @click="saveField('userName')"
          >
            {{ saving ? '保存中…' : '保存' }}
          </button>
          <button type="button" class="uc-btn uc-btn--quiet vs-focus-ring" @click="cancelEdit">
            取消
          </button>
        </div>
      </div>
    </div>

    <div class="field-row">
      <span class="field-label">简介</span>
      <div v-if="editingField !== 'userProfile'" class="field-display">
        <span class="field-value field-value--prose">{{
          loginUser.userProfile || '还没有写下简介。'
        }}</span>
        <button
          type="button"
          class="uc-btn uc-btn--quiet vs-focus-ring"
          aria-label="编辑简介"
          @click="startEdit('userProfile')"
        >
          编辑
        </button>
      </div>
      <div v-else class="field-edit">
        <label class="sr-only" for="uc-edit-userProfile">简介</label>
        <textarea
          id="uc-edit-userProfile"
          ref="editInput"
          v-model="editForm.userProfile"
          class="uc-field"
          rows="3"
          maxlength="200"
          @keydown.esc="cancelEdit"
        ></textarea>
        <p class="uc-hint">最多 200 个字符，Esc 取消。</p>
        <div class="uc-actions field-actions">
          <button
            type="button"
            class="uc-btn uc-btn--accent vs-focus-ring"
            :disabled="saving"
            @click="saveField('userProfile')"
          >
            {{ saving ? '保存中…' : '保存' }}
          </button>
          <button type="button" class="uc-btn uc-btn--quiet vs-focus-ring" @click="cancelEdit">
            取消
          </button>
        </div>
      </div>
    </div>

    <div class="uc-subhead record-heading">
      <span>账号记录</span>
    </div>

    <dl class="record-list">
      <div class="record-row">
        <dt>账号</dt>
        <dd>{{ loginUser.userAccount || '—' }}</dd>
      </div>
      <div class="record-row">
        <dt>身份</dt>
        <dd>{{ roleLabel }}</dd>
      </div>
      <div class="record-row">
        <dt>加入时间</dt>
        <dd>{{ joinLabel }}</dd>
      </div>
    </dl>
  </RecordSection>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import dayjs from 'dayjs'
import { message } from 'ant-design-vue'
import { useLoginUserStore } from '@/stores/userLogin'
import { updateUserUsingPost } from '@/api/userController'
import RecordSection from '@/components/user-center/RecordSection.vue'

const loginUserStore = useLoginUserStore()
// setUserLogin 会整体替换 store 里的对象：跟着 store 走，保存后显示值才会立刻更新
const loginUser = computed(() => loginUserStore.loginUser)

type EditableField = 'userName' | 'userProfile'
const editingField = ref<EditableField | null>(null)
const saving = ref(false)
const editForm = ref<Record<EditableField, string>>({
  userName: '',
  userProfile: '',
})
const editInput = ref<HTMLInputElement | HTMLTextAreaElement>()

const roleLabel = computed(() => {
  if (loginUser.value.userRole === 'admin') return '平台管理员'
  if (loginUser.value.userRole === 'moderator') return '内容处置员'
  return '个人创作者'
})
const joinLabel = computed(() =>
  loginUser.value.createTime ? dayjs(loginUser.value.createTime).format('YYYY 年 M 月 D 日') : '—',
)

const startEdit = (field: EditableField) => {
  editForm.value[field] = loginUser.value[field] ?? ''
  editingField.value = field
  nextTick(() => {
    editInput.value?.focus()
    editInput.value?.select?.()
  })
}

const cancelEdit = () => {
  editingField.value = null
}

const fieldLabels: Record<EditableField, string> = {
  userName: '昵称',
  userProfile: '简介',
}

const saveField = async (field: EditableField) => {
  if (saving.value) return
  saving.value = true
  try {
    const res = await updateUserUsingPost({
      id: loginUser.value.id,
      [field]: editForm.value[field],
    })
    if (res.data.code === 0) {
      loginUserStore.setUserLogin({ ...loginUser.value, [field]: editForm.value[field] })
      message.success(`${fieldLabels[field]}修改成功`)
      editingField.value = null
    } else {
      message.error(res.data.message || `${fieldLabels[field]}修改失败`)
    }
  } catch {
    message.error(`${fieldLabels[field]}修改失败`)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.field-row {
  padding-bottom: var(--vs-space-20);
  margin-bottom: var(--vs-space-20);
  border-bottom: 1px solid var(--vs-rule);
}

.field-label {
  display: block;
  margin-bottom: var(--vs-space-8);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-weight: var(--vs-weight-medium);
}

.field-display {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--vs-space-16);
}

.field-value {
  min-width: 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-medium);
  word-break: break-word;
}

.field-value--prose {
  max-width: 56ch;
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  font-weight: var(--vs-weight-regular);
  text-wrap: pretty;
}

.field-edit {
  max-width: 480px;
}

.field-actions {
  margin-top: var(--vs-space-12);
}

/* 共享层的 `.uc-page .uc-subhead` 会把 margin 收成 0 0 16px，这里用双类名把上间距提回来 */
.uc-subhead.record-heading {
  margin-top: var(--vs-space-32);
}

.record-list {
  margin: 0;
  padding: 0;
}

.record-row {
  display: grid;
  grid-template-columns: 120px minmax(0, 1fr);
  gap: var(--vs-space-16);
  align-items: baseline;
  padding: var(--vs-space-12) 0;
  border-bottom: 1px solid var(--vs-rule);
}

.record-row dt {
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

.record-row dd {
  margin: 0;
  color: var(--vs-ink);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  font-variant-numeric: tabular-nums;
  word-break: break-word;
}

@media (max-width: 520px) {
  .field-display {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--vs-space-4);
  }

  .record-row {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--vs-space-4);
  }
}
</style>
