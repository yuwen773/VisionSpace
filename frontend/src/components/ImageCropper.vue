<template>
  <Teleport to="body">
    <dialog
      v-if="visible"
      ref="dialogRef"
      class="cropper-dialog"
      aria-labelledby="cropper-dialog-title"
      closedby="any"
      @close="handleNativeClose"
      @pointerdown="handleDialogPointerDown"
      @pointerup="handleDialogPointerUp"
    >
      <div class="cropper-modal">
        <!-- 头部 -->
        <header class="modal-header">
          <h1 id="cropper-dialog-title" class="header-title">
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <circle cx="6" cy="6" r="3" />
              <circle cx="6" cy="18" r="3" />
              <line x1="20" y1="4" x2="8.12" y2="15.88" />
              <line x1="14.47" y1="14.48" x2="20" y2="20" />
              <line x1="8.12" y1="8.12" x2="12" y2="12" />
            </svg>
            <span>裁剪编辑</span>
          </h1>
          <button type="button" class="close-btn" aria-label="关闭裁剪编辑" @click="closeModal">
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </header>

        <!-- 裁剪区域 -->
        <div class="cropper-container">
          <vue-cropper
            ref="cropperRef"
            :img="imageUrl"
            output-type="png"
            :info="true"
            :can-move="true"
            :can-move-box="true"
            :fixed-box="false"
            :auto-crop="true"
            :center-box="true"
          />
        </div>

        <!-- 操作工具栏 -->
        <div class="cropper-toolbar">
          <div class="toolbar-group">
            <button
              type="button"
              class="tool-btn"
              @click="rotateLeft"
              :disabled="!canEdit"
              title="向左旋转"
              aria-label="向左旋转"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M2.5 2v6h6" />
                <path d="M2.5 8a10 10 0 1 1 1.5 6" />
              </svg>
              <span>左旋</span>
            </button>
            <button
              type="button"
              class="tool-btn"
              @click="rotateRight"
              :disabled="!canEdit"
              title="向右旋转"
              aria-label="向右旋转"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M21.5 2v6h-6" />
                <path d="M21.5 8a10 10 0 1 0-1.5 6" />
              </svg>
              <span>右旋</span>
            </button>
            <button
              type="button"
              class="tool-btn"
              @click="changeScale(1)"
              :disabled="!canEdit"
              title="放大"
              aria-label="放大"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                <line x1="11" y1="8" x2="11" y2="14" />
                <line x1="8" y1="11" x2="14" y2="11" />
              </svg>
              <span>放大</span>
            </button>
            <button
              type="button"
              class="tool-btn"
              @click="changeScale(-1)"
              :disabled="!canEdit"
              title="缩小"
              aria-label="缩小"
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                <line x1="8" y1="11" x2="14" y2="11" />
              </svg>
              <span>缩小</span>
            </button>
          </div>

          <!-- 团队空间协作状态 -->
          <div class="collab-status" v-if="isTeamSpace">
            <span
              class="status-indicator"
              :class="{ editing: editingUser }"
              aria-hidden="true"
            ></span>
            <span v-if="editingUser">{{ editingUser.userName }} 正在编辑</span>
            <span v-else>可进入编辑</span>
          </div>
        </div>

        <!-- 协作操作 -->
        <div
          class="collab-actions"
          v-if="isTeamSpace && ((canEnterEdit && !editingUser) || canExistEdit)"
        >
          <button
            v-if="canEnterEdit && !editingUser"
            type="button"
            class="action-btn secondary"
            @click="enterEdit"
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            <span>进入编辑</span>
          </button>
          <button v-if="canExistEdit" type="button" class="action-btn danger" @click="exitEdit">
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>退出编辑</span>
          </button>
        </div>

        <!-- 底部操作按钮 -->
        <footer class="modal-footer">
          <button type="button" class="action-btn outline" autofocus @click="closeModal">
            <span>取消</span>
          </button>
          <button
            type="button"
            class="action-btn primary"
            @click="handleConfirm"
            :disabled="!canEdit || loading"
          >
            <svg
              v-if="!loading"
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <svg
              v-else
              aria-hidden="true"
              class="spinner"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <circle cx="12" cy="12" r="10" stroke-opacity="0.3" />
              <path d="M12 2a10 10 0 0 1 10 10" />
            </svg>
            <span>{{ loading ? '处理中...' : '确认裁剪' }}</span>
          </button>
        </footer>
      </div>
    </dialog>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import { uploadPictureUsingPost } from '@/api/pictureController.ts'
import { toId } from '@/utils'
import PictureEditWebSocket, { type PictureEditMessage } from '@/utils/pictureEditWebSocket.ts'
import { PICTURE_EDIT_ACTION_ENUM, PICTURE_EDIT_MESSAGE_TYPE_ENUM } from '@/constants/picture.ts'
import { SPACE_TYPE_ENUM } from '@/constants/space.ts'

interface Props {
  imageUrl?: string
  picture?: API.PictureVO
  onSuccess?: (newPicture: API.PictureVO) => void
  space?: API.SpaceVO
  spaceId?: number | string
}

const props = defineProps<Props>()

const visible = ref<boolean>(false)
const dialogRef = ref<HTMLDialogElement | null>(null)
let pressedOutside = false

const isTeamSpace = computed(() => {
  return props.space?.spaceType === SPACE_TYPE_ENUM.TEAM
})

const supportsClosedBy = () =>
  typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype

const isPointerOutside = (e: PointerEvent, dialog: HTMLDialogElement) => {
  const r = dialog.getBoundingClientRect()
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
}

// 渐进增强：不支持 closedby="any" 的浏览器（如 Safari）回退为按下与释放均在外部才关闭
const handleDialogPointerDown = (e: PointerEvent) => {
  if (supportsClosedBy() || !dialogRef.value) return
  pressedOutside = isPointerOutside(e, dialogRef.value)
}

const handleDialogPointerUp = (e: PointerEvent) => {
  if (supportsClosedBy() || !dialogRef.value) return
  const shouldClose = pressedOutside && isPointerOutside(e, dialogRef.value)
  pressedOutside = false
  if (shouldClose) closeModal()
}

const resetSessionState = () => {
  if (websocket) {
    websocket.disconnect()
  }
  editingUser.value = undefined
  editingSessionId.value = undefined
  selfSessionId.value = undefined
  leaseToken.value = undefined
}

const openModal = () => {
  visible.value = true
  void nextTick(() => {
    const el = dialogRef.value
    if (!el || el.open) return
    if (typeof el.showModal === 'function') {
      el.showModal()
    } else {
      el.setAttribute('open', '')
    }
  })
}

const closeModal = () => {
  const el = dialogRef.value
  if (el?.open && typeof el.close === 'function') {
    el.close()
    return
  }
  visible.value = false
  resetSessionState()
}

const handleNativeClose = () => {
  if (dialogRef.value) {
    dialogRef.value.returnValue = ''
  }
  visible.value = false
  resetSessionState()
}

defineExpose({
  openModal,
})

const cropperRef = ref()

const changeScale = (num: number) => {
  cropperRef.value?.changeScale(num)
  if (num > 0) {
    editAction(PICTURE_EDIT_ACTION_ENUM.ZOOM_IN)
  } else {
    editAction(PICTURE_EDIT_ACTION_ENUM.ZOOM_OUT)
  }
}

const rotateLeft = () => {
  cropperRef.value?.rotateLeft()
  editAction(PICTURE_EDIT_ACTION_ENUM.ROTATE_LEFT)
}

const rotateRight = () => {
  cropperRef.value?.rotateRight()
  editAction(PICTURE_EDIT_ACTION_ENUM.ROTATE_RIGHT)
}

const handleConfirm = () => {
  if (isTeamSpace.value && !leaseToken.value) return
  cropperRef.value?.getCropBlob((blob: Blob) => {
    const fileName = (props.picture?.name || 'image') + '.png'
    const file = new File([blob], fileName, { type: blob.type })
    handleUpload({ file })
  })
}

const loading = ref<boolean>(false)

const handleUpload = async ({ file }: { file: File }) => {
  loading.value = true
  try {
    const params: API.PictureUploadRequest = props.picture ? { id: props.picture.id } : {}
    if (isTeamSpace.value) params.collaborationToken = leaseToken.value
    const spaceId = toId(props.spaceId)
    if (spaceId !== undefined) {
      params.spaceId = spaceId
    }
    const form = new FormData()
    form.append('file', file)
    if (params.id !== undefined) form.append('id', String(params.id))
    if (params.spaceId !== undefined) form.append('spaceId', String(params.spaceId))
    if (params.collaborationToken) form.append('collaborationToken', params.collaborationToken)
    const res = await uploadPictureUsingPost({}, undefined, { data: form })
    if (res.data.code === 0 && res.data.data) {
      message.success('图片裁剪成功')
      props.onSuccess?.(res.data.data)
      closeModal()
    } else {
      message.error(res.data.message || '图片裁剪失败')
    }
  } catch (err: any) {
    message.error('图片上传失败：' + err.message)
  }
  loading.value = false
}

//---------------实时编辑----------------
const editingUser = ref<API.UserVO>()
const editingSessionId = ref<string>()
const selfSessionId = ref<string>()
const leaseToken = ref<string>()

const canEnterEdit = computed(() => {
  return !editingUser.value
})

const canExistEdit = computed(() => {
  return !!selfSessionId.value && editingSessionId.value === selfSessionId.value
})

const canEdit = computed(() => {
  if (!isTeamSpace.value) {
    return true
  }
  return canExistEdit.value && !!leaseToken.value
})

let websocket: PictureEditWebSocket | null

const initWebsocket = () => {
  const pictureId = props.picture?.id
  if (!pictureId || !visible.value) {
    return
  }
  if (websocket) {
    websocket.disconnect()
  }
  websocket = new PictureEditWebSocket(pictureId)
  const connection = websocket
  websocket.connect()

  websocket.on<PictureEditMessage>(PICTURE_EDIT_MESSAGE_TYPE_ENUM.INFO, (msg) => {
    if (!msg) return
    if (msg.selfSessionId) selfSessionId.value = msg.selfSessionId
    if (msg.leaseToken) leaseToken.value = msg.leaseToken
    if (msg.message) message.info(msg.message)
  })

  websocket.on<PictureEditMessage>(PICTURE_EDIT_MESSAGE_TYPE_ENUM.ERROR, (msg) => {
    if (!msg) return
    message.error(msg.message)
    if (msg.leaseLost && canExistEdit.value) {
      editingUser.value = undefined
      editingSessionId.value = undefined
      leaseToken.value = undefined
    }
  })

  websocket.on<PictureEditMessage>(PICTURE_EDIT_MESSAGE_TYPE_ENUM.ENTER_EDIT, (msg) => {
    if (!msg) return
    editingUser.value = msg.user
    editingSessionId.value = msg.sessionId
    message.info(msg.message)
  })

  websocket.on<PictureEditMessage>(PICTURE_EDIT_MESSAGE_TYPE_ENUM.EDIT_ACTION, (msg) => {
    if (!msg) return
    message.info(msg.message)
    switch (msg.editAction) {
      case PICTURE_EDIT_ACTION_ENUM.ROTATE_LEFT:
        cropperRef.value?.rotateLeft()
        break
      case PICTURE_EDIT_ACTION_ENUM.ROTATE_RIGHT:
        cropperRef.value?.rotateRight()
        break
      case PICTURE_EDIT_ACTION_ENUM.ZOOM_IN:
        cropperRef.value?.changeScale(1)
        break
      case PICTURE_EDIT_ACTION_ENUM.ZOOM_OUT:
        cropperRef.value?.changeScale(-1)
        break
    }
  })

  websocket.on<PictureEditMessage>(PICTURE_EDIT_MESSAGE_TYPE_ENUM.EXIT_EDIT, (msg) => {
    if (!msg) return
    message.info(msg.message)
    if (msg.sessionId === editingSessionId.value) {
      editingUser.value = undefined
      editingSessionId.value = undefined
      leaseToken.value = undefined
    }
  })
  websocket.on('close', () => {
    if (websocket !== connection) return
    editingUser.value = undefined
    editingSessionId.value = undefined
    selfSessionId.value = undefined
    leaseToken.value = undefined
  })
}

watch(visible, () => {
  if (isTeamSpace.value) initWebsocket()
})

onUnmounted(() => {
  resetSessionState()
})

const enterEdit = () => {
  if (websocket) {
    websocket.sendMessage({
      type: PICTURE_EDIT_MESSAGE_TYPE_ENUM.ENTER_EDIT,
    })
  }
}

const exitEdit = () => {
  if (websocket) {
    websocket.sendMessage({
      type: PICTURE_EDIT_MESSAGE_TYPE_ENUM.EXIT_EDIT,
    })
  }
}

const editAction = (action: string) => {
  if (websocket) {
    websocket.sendMessage({
      type: PICTURE_EDIT_MESSAGE_TYPE_ENUM.EDIT_ACTION,
      editAction: action,
    })
  }
}
</script>

<style scoped>
/* 原生 <dialog>：仅在 [open] 态下设布局，不覆盖关闭态隐藏 */
.cropper-dialog {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--vs-ink);
  width: min(720px, calc(100vw - 24px));
  max-width: none;
  max-height: calc(100dvh - 32px);
  overflow: visible;
  margin: auto;
}

.cropper-dialog[open] {
  display: flex;
  flex-direction: column;
}

.cropper-dialog:modal {
  overscroll-behavior: contain;
}

.cropper-dialog::backdrop {
  background: color-mix(in oklab, var(--vs-ink) 44%, transparent);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  overflow: hidden;
  overscroll-behavior: contain;
}

.cropper-modal {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: calc(100dvh - 32px);
  background: var(--vs-glass-g2-bg);
  -webkit-backdrop-filter: blur(var(--vs-glass-g2-blur)) saturate(var(--vs-glass-g2-saturate));
  backdrop-filter: blur(var(--vs-glass-g2-blur)) saturate(var(--vs-glass-g2-saturate));
  border: 1px solid var(--vs-edge-border);
  border-radius: var(--vs-radius-xl);
  box-shadow:
    inset 0 1px 1px var(--vs-edge-highlight),
    0 0 0 1px var(--vs-edge-ring),
    var(--vs-shadow-s3);
  overflow: hidden;
  font-family: var(--vs-font-sans);
}

@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .cropper-modal {
    background: var(--vs-surface);
  }
}

/* 头部 */
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--vs-space-20) var(--vs-space-24);
  border-bottom: 1px solid var(--vs-rule);
}

.header-title {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  margin: 0;
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.header-title svg {
  color: var(--vs-accent);
  flex-shrink: 0;
}

.close-btn {
  width: var(--vs-touch-target);
  height: var(--vs-touch-target);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--vs-radius-pill);
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.close-btn:hover {
  background: var(--vs-raised);
  color: var(--vs-ink);
}

.close-btn:focus-visible,
.tool-btn:focus-visible,
.action-btn:focus-visible {
  outline: var(--vs-focus-width) solid var(--vs-focus);
  outline-offset: var(--vs-focus-offset);
}

/* 裁剪画布区 */
.cropper-container {
  flex: 1;
  min-height: 360px;
  max-height: 460px;
  padding: var(--vs-space-16);
  background: var(--vs-raised);
}

.cropper-container :deep(.vue-cropper) {
  width: 100% !important;
  height: 360px !important;
  border-radius: var(--vs-radius-md);
  overflow: hidden;
  background: var(--vs-canvas);
}

/* 操作工具栏 */
.cropper-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--vs-space-12);
  padding: var(--vs-space-16) var(--vs-space-24);
  border-top: 1px solid var(--vs-rule);
  border-bottom: 1px solid var(--vs-rule);
}

.toolbar-group {
  display: flex;
  flex-wrap: wrap;
  gap: var(--vs-space-8);
}

.tool-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: var(--vs-touch-target);
  padding: 0 var(--vs-space-16);
  background: var(--vs-chip-bg);
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-md);
  box-shadow: var(--vs-chip-shadow);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.tool-btn:hover:not(:disabled) {
  background: var(--vs-chip-bg-hover);
  border-color: color-mix(in oklab, var(--vs-accent) 36%, transparent);
  color: var(--vs-accent);
}

.tool-btn:disabled {
  background: var(--vs-raised);
  border-color: var(--vs-rule);
  color: var(--vs-ink-disabled);
  box-shadow: none;
  cursor: not-allowed;
}

.collab-status {
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-8);
  padding: 6px var(--vs-space-12);
  background: var(--vs-raised);
  border: 1px solid var(--vs-rule);
  border-radius: var(--vs-radius-pill);
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

.status-indicator {
  width: 8px;
  height: 8px;
  background: var(--vs-ink-muted);
  border-radius: var(--vs-radius-pill);
}

.status-indicator.editing {
  background: var(--vs-success);
}

/* 协作操作 */
.collab-actions {
  display: flex;
  justify-content: center;
  gap: var(--vs-space-12);
  padding: var(--vs-space-12) var(--vs-space-24);
  border-bottom: 1px solid var(--vs-rule);
}

/* 底部操作 */
.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--vs-space-12);
  padding: var(--vs-space-16) var(--vs-space-24);
}

.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-8);
  min-height: var(--vs-touch-target);
  padding: 0 var(--vs-space-20);
  border-radius: var(--vs-radius-md);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  transition:
    background var(--vs-duration-state) var(--vs-ease-out),
    border-color var(--vs-duration-state) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.action-btn:disabled {
  background: var(--vs-raised);
  border: 1px solid var(--vs-rule);
  color: var(--vs-ink-disabled);
  box-shadow: none;
  cursor: not-allowed;
  transform: none;
}

.action-btn.primary {
  background: var(--vs-cta-bg);
  border: 1px solid transparent;
  color: var(--vs-ink-on-accent);
  box-shadow: var(--vs-cta-shadow);
}

.action-btn.primary:hover:not(:disabled) {
  background: var(--vs-cta-bg-hover);
  transform: translateY(-0.5px);
}

.action-btn.primary:active:not(:disabled) {
  background: var(--vs-accent-pressed);
  transform: translateY(0.5px);
}

.action-btn.secondary {
  background: var(--vs-accent-soft);
  border: 1px solid color-mix(in oklab, var(--vs-accent) 28%, transparent);
  color: var(--vs-accent);
}

.action-btn.secondary:hover:not(:disabled) {
  border-color: var(--vs-accent);
}

.action-btn.danger {
  background: color-mix(in oklab, var(--vs-danger) 12%, transparent);
  border: 1px solid color-mix(in oklab, var(--vs-danger) 36%, transparent);
  color: var(--vs-danger);
}

.action-btn.danger:hover:not(:disabled) {
  background: color-mix(in oklab, var(--vs-danger) 18%, transparent);
  border-color: var(--vs-danger);
}

.action-btn.outline {
  background: var(--vs-chip-bg);
  border: 1px solid var(--vs-chip-border);
  box-shadow: var(--vs-chip-shadow);
  color: var(--vs-ink);
}

.action-btn.outline:hover:not(:disabled) {
  background: var(--vs-chip-bg-hover);
  border-color: color-mix(in oklab, var(--vs-accent) 32%, transparent);
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 640px) {
  .modal-header {
    padding: var(--vs-space-16);
  }

  .cropper-container {
    min-height: 260px;
    padding: var(--vs-space-12);
  }

  .cropper-container :deep(.vue-cropper) {
    height: 260px !important;
  }

  .cropper-toolbar {
    padding: var(--vs-space-12) var(--vs-space-16);
  }

  .tool-btn {
    padding: 0 var(--vs-space-12);
  }

  .tool-btn span {
    display: none;
  }

  .modal-footer {
    padding: var(--vs-space-12) var(--vs-space-16);
  }
}

@media (forced-colors: active) {
  .cropper-modal,
  .tool-btn,
  .action-btn {
    border: 1px solid ButtonText;
    box-shadow: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .close-btn,
  .tool-btn,
  .action-btn {
    transition: none;
  }

  .spinner {
    animation: none;
  }
}
</style>
