<template>
  <div
    class="agent-chat-input"
    :class="{
      focused: isFocused,
      'has-content': inputText.length > 0 || attachments.length > 0,
      'is-dragging': dragging,
    }"
    @dragenter.prevent="onDragEnter"
    @dragover.prevent="onDragOver"
    @dragleave.prevent="onDragLeave"
    @drop.prevent="onDrop"
  >
    <div class="input-container vs-glass vs-glass-g2 vs-shadow-2">
      <!-- Attachment preview strip -->
      <div v-if="attachments.length > 0" class="attachment-strip">
        <div
          v-for="att in attachments"
          :key="att.id"
          class="attachment-card"
          :class="att.status"
          :title="att.status === 'error' ? att.error : att.name"
        >
          <!-- Image preview -->
          <template v-if="att.previewUrl">
            <button
              type="button"
              class="img-preview"
              :aria-label="'预览附件：' + att.name"
              @click="openPreview(att.previewUrl!)"
            >
              <img :src="att.previewUrl" :alt="att.name" />
              <span v-if="att.status === 'uploading'" class="upload-state">
                <span class="upload-spinner" aria-hidden="true"></span>
              </span>
              <span v-else-if="att.status === 'error'" class="upload-state error">上传失败</span>
              <span v-else class="img-zoom-hint" aria-hidden="true">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
            </button>
            <button
              v-if="att.status === 'error'"
              class="retry-badge"
              @click.stop="retryUpload(att)"
              :aria-label="'重试上传 ' + att.name"
            >
              重试
            </button>
            <button
              class="remove-badge"
              @click="removeAttachment(att)"
              :aria-label="'移除 ' + att.name"
            >
              &times;
            </button>
          </template>
          <!-- File chip -->
          <template v-else>
            <div class="file-icon">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                <polyline points="13 2 13 9 20 9" />
              </svg>
            </div>
            <span class="file-name">{{ truncateName(att.name) }}</span>
            <button
              class="remove-badge"
              @click="removeAttachment(att)"
              :aria-label="'移除 ' + att.name"
            >
              &times;
            </button>
          </template>
        </div>
      </div>

      <!-- Textarea：正文在上，工具条在下（VDS-36 参考稿的输入区构图） -->
      <div class="textarea-wrap">
        <textarea
          ref="textareaRef"
          v-model="inputText"
          :placeholder="
            inputText.length === 0 && attachments.length === 0
              ? '描述你的想法，或上传图片作为参考…'
              : ''
          "
          :rows="1"
          class="chat-textarea"
          aria-label="输入消息"
          @input="autoResize"
          @focus="isFocused = true"
          @blur="isFocused = false"
          @keydown="handleKeydown"
          @paste="handlePaste"
        />
        <transition name="count-fade">
          <span v-if="inputText.length > 0" class="char-count">{{ inputText.length }}</span>
        </transition>
      </div>

      <!-- 底部工具条：附件在左，发送在右 -->
      <div class="input-toolbar">
        <div class="toolbar-left">
          <button
            class="toolbar-btn attach-btn"
            :disabled="!attachmentsEnabled"
            @click="triggerFilePicker"
            aria-label="添加附件"
            :title="
              attachmentsEnabled ? '上传图片（JPG/PNG/WebP，最大 2MB）' : '当前模式下不能上传图片'
            "
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path
                d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"
              />
            </svg>
          </button>
          <input
            ref="fileInputRef"
            type="file"
            multiple
            :accept="ATTACHMENT_ACCEPT_ATTR"
            class="hidden-input"
            @change="handleFileSelect"
          />
          <span class="toolbar-hint" aria-hidden="true">Enter 发送 · Shift+Enter 换行</span>
        </div>

        <!-- Send / Stop -->
        <transition name="action-swap" mode="out-in">
          <button
            v-if="!loading"
            key="send"
            class="action-btn send-btn"
            :disabled="!canSend"
            :title="busy ? '正在重新生成，请稍候' : '发送'"
            @click="handleSend"
            aria-label="发送"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>

          <button
            v-else
            key="stop"
            class="action-btn stop-btn"
            @click="handleStop"
            aria-label="停止生成"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <rect x="4" y="4" width="16" height="16" rx="3" />
            </svg>
          </button>
        </transition>
      </div>
    </div>

    <!-- Hint -->
    <div class="input-hint">
      <span class="disclaimer">内容由AI生成，仅供参考</span>
    </div>

    <!-- 拖拽遮罩：用计数器判断何时真正离开，避免子元素反复触发 dragleave -->
    <transition name="drag-mask">
      <div v-if="dragging" class="drag-mask" aria-hidden="true">
        <div class="drag-mask-inner">松开即可上传图片</div>
      </div>
    </transition>

    <!-- Full-size image preview lightbox -->
    <ImagePreview v-model:open="previewOpen" :url="lightboxUrl" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch, onUnmounted } from 'vue'
import { message } from 'ant-design-vue'
import ImagePreview from '@/components/ImagePreview.vue'
import { deleteAgentImage, uploadAgentImage, type AgentImage } from '@/api-custom/agent'
import { ATTACHMENT_ACCEPT_ATTR, validateAttachment } from '@/utils/attachmentPolicy'

type AttachmentStatus = 'uploading' | 'done' | 'error'

interface Attachment {
  id: string
  file: File
  name: string
  previewUrl: string | null
  status: AttachmentStatus
  resource?: AgentImage
  error?: string
  /**
   * 已从草稿移除。上传是跨会话异步的，不能靠"是否还在当前数组里"判断，
   * 否则切到别的会话再回来时状态会被误判。
   */
  removed?: boolean
}

interface Draft {
  text: string
  attachments: Attachment[]
}

interface Props {
  loading?: boolean
  /**
   * 有不能被打断的后台请求（如重新生成）在跑。
   * 此时发不出去：页面会拒绝，但输入框若已清空草稿就会丢字丢图，
   * 所以在这里就禁掉发送。
   */
  busy?: boolean
  /** 当前会话标识：草稿按会话隔离，切换会话不丢输入 */
  sessionId?: string
  /** 站内找图模式不允许上传附件 */
  attachmentsEnabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  busy: false,
  sessionId: '',
  attachmentsEnabled: true,
})

const emit = defineEmits<{
  (e: 'send', text: string, uploaded: AgentImage[]): void
  (e: 'stop'): void
}>()

const inputText = ref('')
const isFocused = ref(false)
const textareaRef = ref<HTMLTextAreaElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)
const attachments = ref<Attachment[]>([])
const previewOpen = ref(false)
const lightboxUrl = ref('')

// 草稿按会话隔离：只放内存，与 chat-demo 的做法一致，离开页面即丢弃
const drafts = new Map<string, Draft>()
let activeSession = props.sessionId || ''

const openPreview = (url: string) => {
  lightboxUrl.value = url
  previewOpen.value = true
}

const canSend = computed(() => {
  // 后台请求未结束时页面会拒绝发送，提前禁掉，避免草稿被清空却发不出去
  if (props.busy) return false
  // 只要还有上传中或失败的附件，就不允许发送：发出去会缺图
  if (attachments.value.some((att) => att.status !== 'done')) return false
  return Boolean(inputText.value.trim()) || attachments.value.length > 0
})

// Truncate filename: keep extension, middle-truncate the name part
const truncateName = (name: string, maxLen = 16): string => {
  if (name.length <= maxLen) return name
  const dotIdx = name.lastIndexOf('.')
  const ext = dotIdx >= 0 ? name.slice(dotIdx) : ''
  const base = dotIdx >= 0 ? name.slice(0, dotIdx) : name
  const keep = maxLen - ext.length - 3 // 3 for "..."
  if (keep <= 0) return name.slice(0, maxLen)
  return base.slice(0, Math.ceil(keep / 2)) + '...' + base.slice(-Math.floor(keep / 2)) + ext
}

const autoResize = () => {
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = Math.min(el.scrollHeight, 160) + 'px'
}

const handleKeydown = (e: KeyboardEvent) => {
  // Safari 在输入法回车上屏时可能上报 isComposing=false，需同时判断 keyCode=229
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault()
    handleSend()
  }
}

const handlePaste = (e: ClipboardEvent) => {
  if (!props.attachmentsEnabled) return
  const items = e.clipboardData?.items
  if (!items) return

  const files: File[] = []
  for (const item of items) {
    if (item.kind === 'file') {
      const file = item.getAsFile()
      if (file) files.push(file)
    }
  }
  if (files.length > 0) {
    e.preventDefault()
    addFiles(files)
  }
}

const validate = (file: File): string | null => validateAttachment(file)

const upload = async (att: Attachment) => {
  att.removed = false
  att.status = 'uploading'
  att.error = undefined
  try {
    const resource = await uploadAgentImage(att.file)
    // 上传期间被移除：这张图不会随消息发送，直接回收
    if (att.removed) {
      void deleteAgentImage(resource.resourceId).catch(() => {})
      return
    }
    att.resource = resource
    att.status = 'done'
  } catch (error) {
    if (att.removed) return
    att.status = 'error'
    att.error = error instanceof Error ? error.message : '上传失败'
  }
}

const addFiles = (files: File[]) => {
  if (!props.attachmentsEnabled) {
    message.warning('当前模式下不能上传图片')
    return
  }
  const accepted: Attachment[] = []
  for (const file of files) {
    const error = validate(file)
    if (error) {
      message.error(`${file.name}：${error}`)
      continue
    }
    accepted.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      file,
      name: file.name,
      previewUrl: URL.createObjectURL(file),
      status: 'uploading',
    })
  }
  attachments.value.push(...accepted)
  // 上传必须操作数组里的响应式代理：直接改原始对象不会驱动视图
  const added = attachments.value.slice(attachments.value.length - accepted.length)
  // 每个附件独立上传：一个失败不影响其他文件
  for (const att of added) void upload(att)
}

const retryUpload = (att: Attachment) => {
  if (att.status !== 'error') return
  void upload(att)
}

const removeAttachment = (att: Attachment) => {
  const index = attachments.value.indexOf(att)
  if (index === -1) return
  attachments.value.splice(index, 1)
  att.removed = true
  if (att.previewUrl) URL.revokeObjectURL(att.previewUrl)
  // 已上传但未发送的图片要回收，避免留下孤儿资源
  if (att.status === 'done' && att.resource) {
    void deleteAgentImage(att.resource.resourceId).catch(() => {})
  }
}

const triggerFilePicker = () => {
  if (!props.attachmentsEnabled) return
  fileInputRef.value?.click()
}

const handleFileSelect = (e: Event) => {
  const input = e.target as HTMLInputElement
  if (!input.files) return
  addFiles(Array.from(input.files))
  input.value = ''
}

const clearDraft = () => {
  inputText.value = ''
  attachments.value.forEach((a) => {
    a.removed = true
    if (a.previewUrl) URL.revokeObjectURL(a.previewUrl)
  })
  attachments.value = []
  drafts.set(activeSession, { text: '', attachments: [] })
  nextTick(() => {
    if (textareaRef.value) textareaRef.value.style.height = 'auto'
  })
}

const handleSend = () => {
  if (!canSend.value) return
  const uploaded = attachments.value
    .map((att) => att.resource)
    .filter((resource): resource is AgentImage => Boolean(resource))
  emit('send', inputText.value.trim(), uploaded)
  clearDraft()
}

const handleStop = () => {
  emit('stop')
}

// ============ 拖拽上传 ============
const dragDepth = ref(0)
const dragging = computed(() => dragDepth.value > 0)

const carriesFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files')

const onDragEnter = (e: DragEvent) => {
  if (!props.attachmentsEnabled || !carriesFiles(e)) return
  dragDepth.value++
}

const onDragOver = (e: DragEvent) => {
  if (props.attachmentsEnabled && carriesFiles(e)) e.preventDefault()
}

const onDragLeave = () => {
  dragDepth.value = Math.max(0, dragDepth.value - 1)
}

const onDrop = (e: DragEvent) => {
  dragDepth.value = 0
  if (!props.attachmentsEnabled) return
  const files = Array.from(e.dataTransfer?.files ?? [])
  if (files.length > 0) addFiles(files)
}

// ============ 草稿隔离 ============
const saveDraft = () => {
  drafts.set(activeSession, { text: inputText.value, attachments: attachments.value })
}

watch(
  () => props.sessionId,
  (next) => {
    const key = next || ''
    if (key === activeSession) return
    saveDraft()
    activeSession = key
    const draft = drafts.get(key)
    inputText.value = draft?.text ?? ''
    attachments.value = draft?.attachments ?? []
    nextTick(autoResize)
  },
)

onUnmounted(() => {
  // 离开页面时未发送的附件全部回收：预览地址与已上传资源都不能留下。
  // 草稿可能和当前附件是同一批对象，按资源标识去重。
  const seenResources = new Set<string>()
  const pending: Attachment[] = [
    ...attachments.value,
    ...[...drafts.values()].flatMap((draft) => draft.attachments),
  ]
  for (const att of pending) {
    // 标记为已移除：仍在途的上传完成后会自行删除刚创建的资源
    att.removed = true
    if (att.previewUrl) URL.revokeObjectURL(att.previewUrl)
    const resourceId = att.resource?.resourceId
    if (resourceId === undefined) continue
    const key = String(resourceId)
    if (seenResources.has(key)) continue
    seenResources.add(key)
    void deleteAgentImage(resourceId).catch(() => {})
  }
})
</script>

<style scoped>
/* ============ Root ============ */
.agent-chat-input {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  padding: 12px clamp(16px, 4vw, 24px) 8px;
}

/* ============ Input Container：G2 液态玻璃对话输入区（DESIGN 定 Composer=G2；G3 未验证不得承载文字） ============ */
.input-container {
  overflow: hidden;
  border-radius: var(--vs-radius-xl);
  transition:
    border-color var(--vs-duration-state) var(--vs-ease-out),
    box-shadow var(--vs-duration-state) var(--vs-ease-out);
}

.agent-chat-input.focused .input-container {
  box-shadow:
    inset 0 1px 2px var(--vs-edge-highlight),
    var(--vs-shadow-s2),
    0 0 0 3px var(--vs-focus-halo);
  /* 焦点轮廓不可由光晕代替（materials.md）：2px 实线 --vs-focus 作主指示，光晕保留为辅助 */
  outline: 2px solid var(--vs-focus);
  outline-offset: 2px;
}

/* ============ Attachment Strip ============ */
.attachment-strip {
  display: flex;
  flex-wrap: wrap;
  gap: var(--vs-space-8);
  padding: var(--vs-space-12) var(--vs-space-12) 0;
}

.attachment-card {
  position: relative;
  animation: cardIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
}

@keyframes cardIn {
  from {
    opacity: 0;
    transform: scale(0.85) translateY(6px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

/* -- Image preview -- */
.img-preview {
  padding: 0;
  position: relative;
  width: 64px;
  height: 64px;
  overflow: hidden;
  border: 1px solid var(--vs-edge-border);
  border-radius: var(--vs-radius-md);
  background: var(--vs-raised);
  cursor: pointer;
  transition:
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-hover) var(--vs-ease-out);
}

.img-preview:hover {
  border-color: var(--vs-accent);
  transform: scale(1.03);
}

.img-preview:focus-visible {
  outline: var(--vs-focus-width) solid var(--vs-focus);
  outline-offset: var(--vs-focus-offset);
}

.img-preview:hover .img-zoom-hint,
.img-preview:focus-visible .img-zoom-hint {
  opacity: 1;
}

.img-preview img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.img-zoom-hint {
  position: absolute;
  right: 4px;
  bottom: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: var(--vs-radius-xs);
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  opacity: 0;
  backdrop-filter: blur(4px);
  transition: opacity 0.15s ease;
}

/* -- File chip -- */
.attachment-card:has(.file-icon) {
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-8);
  padding: 8px 10px 8px 12px;
  border: 1px solid var(--vs-edge-border);
  border-radius: var(--vs-radius-md);
  background: var(--vs-raised);
}

.file-icon {
  flex-shrink: 0;
  color: var(--vs-ink-muted);
}

.file-name {
  max-width: 160px;
  overflow: hidden;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-weight: var(--vs-weight-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* -- Remove button -- */
.remove-badge {
  position: absolute;
  top: -6px;
  right: -6px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 2px solid var(--vs-surface);
  border-radius: 50%;
  background: var(--vs-raised);
  color: var(--vs-ink-muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.remove-badge:hover {
  background: var(--vs-danger);
  border-color: var(--vs-danger);
  color: var(--vs-ink-on-accent);
}

.attachment-card:has(.file-icon) .remove-badge {
  position: static;
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: var(--vs-radius-xs);
  background: transparent;
  font-size: 14px;
}

.attachment-card:has(.file-icon) .remove-badge:hover {
  background: color-mix(in srgb, var(--vs-danger) 14%, transparent);
  color: var(--vs-danger);
}

/* ============ 上传状态 ============ */
.attachment-card.error .img-preview {
  border-color: var(--vs-danger);
}

.upload-state {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.attachment-card.error .upload-state {
  background: color-mix(in srgb, var(--vs-danger) 78%, transparent);
}

.upload-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  border-radius: 50%;
  animation: upload-spin 0.8s linear infinite;
}

@keyframes upload-spin {
  to {
    transform: rotate(360deg);
  }
}

.retry-badge {
  position: absolute;
  bottom: -8px;
  left: 50%;
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 2px 8px;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-danger);
  color: var(--vs-ink-on-accent);
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  transform: translateX(-50%);
}

.retry-badge:hover {
  filter: brightness(1.08);
}

/* ============ 拖拽遮罩 ============ */
.drag-mask {
  position: absolute;
  inset: 6px;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px dashed var(--vs-accent);
  border-radius: var(--vs-radius-xl);
  background: color-mix(in srgb, var(--vs-surface) 88%, transparent);
  backdrop-filter: blur(6px);
  pointer-events: none;
}

.drag-mask-inner {
  color: var(--vs-accent);
  font-size: var(--vs-text-body);
  font-weight: var(--vs-weight-semibold);
}

.drag-mask-enter-active,
.drag-mask-leave-active {
  transition: opacity 0.15s ease;
}

.drag-mask-enter-from,
.drag-mask-leave-to {
  opacity: 0;
}

.hidden-input {
  display: none;
}

/* ============ Textarea ============ */
.textarea-wrap {
  position: relative;
  min-width: 0;
}

.chat-textarea {
  width: 100%;
  min-height: 28px;
  padding: var(--vs-space-16) var(--vs-space-20) var(--vs-space-8);
  border: 0;
  outline: none;
  /* 输入区垫实体底色：正文与占位符在任意玻璃底图下都按 surface 比值达标 */
  background: var(--vs-surface);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: 15px;
  line-height: 1.6;
  resize: none;
  overflow-y: auto;
}

.chat-textarea::placeholder {
  color: var(--vs-ink-placeholder);
}

.chat-textarea::-webkit-scrollbar {
  width: 3px;
}

.chat-textarea::-webkit-scrollbar-thumb {
  background: var(--vs-edge-border);
  border-radius: 3px;
}

.char-count {
  position: absolute;
  right: var(--vs-space-20);
  bottom: 2px;
  color: var(--vs-ink-muted);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}

.count-fade-enter-active,
.count-fade-leave-active {
  transition: opacity 150ms ease;
}

.count-fade-enter-from,
.count-fade-leave-to {
  opacity: 0;
}

/* ============ 底部工具条 ============ */
.input-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vs-space-8);
  padding: var(--vs-space-4) var(--vs-space-8) var(--vs-space-8);
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: var(--vs-space-4);
  min-width: 0;
}

.toolbar-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: var(--vs-radius-md);
  background: transparent;
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.toolbar-btn:hover {
  background: color-mix(in srgb, var(--vs-ink) 6%, transparent);
  color: var(--vs-ink);
}

.toolbar-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.toolbar-btn:disabled:hover {
  background: transparent;
  color: var(--vs-ink-muted);
}

.attach-btn:hover:not(:disabled) {
  background: var(--vs-accent-soft);
  color: var(--vs-accent);
}

.toolbar-hint {
  overflow: hidden;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ============ Send / Stop ============ */
.action-btn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: var(--vs-radius-pill);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

/* -- Send：光感紫渐变胶囊 + 柔和投影 -- */
.send-btn {
  background: var(--vs-cta-bg);
  box-shadow: var(--vs-cta-shadow);
  color: var(--vs-ink-on-accent);
}

.send-btn:disabled {
  background: var(--vs-raised);
  box-shadow: none;
  color: var(--vs-ink-disabled);
  cursor: not-allowed;
}

.send-btn:not(:disabled):hover {
  background: var(--vs-cta-bg-hover);
  transform: translateY(-0.5px);
}

.send-btn:not(:disabled):active {
  transform: scale(0.94);
}

/* -- Stop：表示「正在输出」的状态色 -- */
.stop-btn {
  background: var(--vs-danger);
  color: var(--vs-ink-on-accent);
}

.stop-btn:hover {
  filter: brightness(1.08);
}

.stop-btn:active {
  transform: scale(0.94);
}

/* Button swap transition */
.action-swap-enter-active {
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.action-swap-leave-active {
  transition: all 0.15s ease;
}

.action-swap-enter-from,
.action-swap-leave-to {
  opacity: 0;
  transform: scale(0.8);
}

/* ============ Hint (disclaimer) ============ */
.input-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: var(--vs-space-8);
  color: var(--vs-ink-muted);
  font-size: 10px;
  letter-spacing: 0.02em;
  opacity: 0.7;
}

.disclaimer {
  font-style: normal;
}

@media (prefers-reduced-motion: reduce) {
  .attachment-card {
    animation: none;
  }

  .upload-spinner {
    animation: none;
  }
}

/* 触屏：附件与发送都补到 44px 命中区 */
@media (pointer: coarse) {
  .toolbar-btn,
  .action-btn {
    width: 44px;
    height: 44px;
  }
}

/* ============ 响应式 ============ */
@media (max-width: 640px) {
  .agent-chat-input {
    padding: 6px 10px 4px;
  }

  .input-container {
    border-radius: var(--vs-radius-lg);
  }

  .attachment-strip {
    padding: 10px 10px 0;
  }

  .toolbar-hint {
    display: none;
  }
}
</style>
