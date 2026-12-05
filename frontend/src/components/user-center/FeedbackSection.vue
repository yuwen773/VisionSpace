<template>
  <RecordSection
    title="意见反馈"
    lede="你遇到的问题和建议是我们改进的依据。选择一个类型，写下发生了什么；最多可以附五张截图。"
  >
    <form class="feedback-form" novalidate @submit.prevent="doFeedbackSubmit">
      <!-- 类型 -->
      <fieldset class="type-fieldset">
        <legend class="uc-label">反馈类型</legend>
        <div class="type-cards">
          <label
            v-for="item in feedbackTypeOptions"
            :key="item.value"
            class="type-card"
            :class="{ 'is-active': feedbackForm.type === item.value }"
          >
            <input
              v-model="feedbackForm.type"
              class="sr-only"
              type="radio"
              name="uc-feedback-type"
              :value="item.value"
            />
            <component :is="item.icon" :size="18" aria-hidden="true" class="type-icon" />
            <span class="type-name">{{ item.label }}</span>
          </label>
        </div>
      </fieldset>

      <!-- 标题 -->
      <div class="uc-form-row">
        <label class="uc-label" for="uc-feedback-title">
          <span>标题</span>
          <span class="uc-label__count">{{ feedbackForm.title.length }} / 50</span>
        </label>
        <input
          id="uc-feedback-title"
          v-model="feedbackForm.title"
          class="uc-field"
          type="text"
          maxlength="50"
          placeholder="请简要描述你的问题"
          @input="formError = ''"
        />
      </div>

      <!-- 描述 -->
      <div class="uc-form-row">
        <label class="uc-label" for="uc-feedback-content">
          <span>详细描述</span>
          <span class="uc-label__count">{{ feedbackForm.content.length }} / 2000</span>
        </label>
        <textarea
          id="uc-feedback-content"
          v-model="feedbackForm.content"
          class="uc-field"
          rows="6"
          maxlength="2000"
          placeholder="请详细描述你的问题或建议……"
          @input="formError = ''"
        ></textarea>
      </div>

      <!-- 附件 -->
      <div class="uc-form-row">
        <span class="uc-label">
          <span>附件截图</span>
          <span class="uc-label__count">
            {{ feedbackForm.attachments.length }} / 5 · 单张不超过 5MB
          </span>
        </span>
        <div class="upload-list">
          <div
            v-for="(attachment, index) in feedbackForm.attachments"
            :key="attachment.id ?? index"
            class="upload-item"
          >
            <img :src="contentSrc(attachment.url)" alt="反馈附件截图" />
            <button
              type="button"
              class="upload-remove vs-focus-ring"
              :aria-label="`移除第 ${index + 1} 张附件`"
              @click="removeFeedbackPicture(index)"
            >
              <X :size="14" aria-hidden="true" />
            </button>
          </div>
          <button
            v-if="feedbackForm.attachments.length < 5"
            type="button"
            class="upload-trigger vs-focus-ring"
            @click="triggerFeedbackUpload"
          >
            <Plus :size="20" aria-hidden="true" />
            <span>添加截图</span>
          </button>
        </div>
        <input
          ref="feedbackFileInputRef"
          type="file"
          accept="image/*"
          multiple
          hidden
          @change="handleFeedbackFileChange"
        />
      </div>

      <p v-if="formError" class="uc-status uc-status--error" role="alert">{{ formError }}</p>

      <div class="uc-actions submit-row">
        <button
          type="submit"
          class="uc-btn uc-btn--accent vs-focus-ring"
          :disabled="feedbackSubmitting"
        >
          {{ feedbackSubmitting ? '提交中…' : '提交反馈' }}
        </button>
      </div>
    </form>
  </RecordSection>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { message } from 'ant-design-vue'
import { Lightbulb, Flag, Ticket, Plus, X } from 'lucide-vue-next'
import { addFeedbackUsingPost, uploadFeedbackAttachmentUsingPost } from '@/api/feedbackController'
import { attachmentIdsOf } from '@/api-custom/resourceProtection'
import { contentSrc } from '@/utils'
import RecordSection from '@/components/user-center/RecordSection.vue'

const feedbackTypeOptions = [
  { value: 1, label: '产品建议', icon: Lightbulb },
  { value: 2, label: '内容举报', icon: Flag },
  { value: 3, label: '工单支持', icon: Ticket },
]

const feedbackForm = ref({
  type: 1,
  title: '',
  content: '',
  // 附件只保存服务端登记的标识与受控入口：源站地址不进入表单
  attachments: [] as API.FeedbackAttachmentVO[],
})

const feedbackSubmitting = ref(false)
const formError = ref('')
const feedbackFileInputRef = ref<HTMLInputElement | null>(null)

const triggerFeedbackUpload = () => {
  feedbackFileInputRef.value?.click()
}

const handleFeedbackFileChange = async (e: Event) => {
  const files = (e.target as HTMLInputElement).files
  if (!files) return

  const maxUploads = Math.min(files.length, 5 - feedbackForm.value.attachments.length)
  const uploadPromises: Promise<void>[] = []

  for (let i = 0; i < maxUploads; i++) {
    const file = files[i]
    if (!file.type.startsWith('image/')) {
      message.warning(`${file.name} 不是图片文件，已跳过`)
      continue
    }
    if (file.size > 5 * 1024 * 1024) {
      message.warning(`${file.name} 超过 5MB，已跳过`)
      continue
    }
    uploadPromises.push(
      (async () => {
        try {
          const res = await uploadFeedbackAttachmentUsingPost({}, file)
          // 上传接口返回附件标识与受控入口，不返回源站地址
          const attachment = res.data.data
          if (res.data.code === 0 && attachment?.id) {
            feedbackForm.value.attachments.push(attachment)
          } else {
            message.error(res.data.message || '图片上传失败')
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : '图片上传失败'
          message.error(msg)
        }
      })(),
    )
  }

  await Promise.all(uploadPromises)
  ;(e.target as HTMLInputElement).value = ''
}

const removeFeedbackPicture = (index: number) => {
  feedbackForm.value.attachments.splice(index, 1)
}

const doFeedbackSubmit = async () => {
  if (!feedbackForm.value.title.trim()) {
    formError.value = '请填写标题，让团队知道这条反馈关于什么。'
    return
  }
  if (!feedbackForm.value.content.trim()) {
    formError.value = '请补充详细描述，方便我们复现或理解。'
    return
  }
  formError.value = ''

  feedbackSubmitting.value = true
  try {
    const res = await addFeedbackUsingPost({
      type: feedbackForm.value.type,
      title: feedbackForm.value.title,
      content: feedbackForm.value.content,
      // 附件标识原样提交：服务端按十进制字符串给出，转成 number 会丢精度，
      // 按类型过滤会让附件静默丢失
      attachmentIds: attachmentIdsOf(feedbackForm.value.attachments),
    })
    if (res.data.code === 0) {
      message.success('反馈提交成功，感谢你的意见')
      feedbackForm.value = { type: 1, title: '', content: '', attachments: [] }
    } else {
      formError.value = res.data.message || '提交失败，请稍后重试。'
    }
  } catch {
    formError.value = '提交失败，请稍后重试。'
  } finally {
    feedbackSubmitting.value = false
  }
}
</script>

<style scoped>
.feedback-form {
  max-width: 640px;
}

.type-fieldset {
  margin: 0 0 var(--vs-space-20);
  padding: 0;
  border: 0;
}

.type-fieldset legend {
  width: 100%;
  padding: 0;
}

.type-cards {
  display: flex;
  flex-wrap: wrap;
  gap: var(--vs-space-12);
}

.type-card {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-8);
  min-block-size: var(--vs-control-height-button);
  padding: 0 var(--vs-space-16);
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  box-shadow: var(--vs-chip-shadow);
  color: var(--vs-ink);
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    box-shadow var(--vs-duration-hover) var(--vs-ease-out);
}

.type-card:hover {
  border-color: color-mix(in oklab, var(--vs-accent) 32%, transparent);
  background: var(--vs-chip-bg-hover);
}

.type-card.is-active {
  border-color: transparent;
  background: var(--vs-chip-selected-bg);
  color: var(--vs-chip-selected-ink);
  box-shadow: var(--vs-chip-selected-shadow);
}

.type-card:focus-within {
  outline: var(--vs-focus-width) solid var(--vs-focus);
  outline-offset: var(--vs-focus-offset);
}

.type-icon {
  flex: none;
}

.upload-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--vs-space-12);
}

.upload-item {
  position: relative;
  width: 88px;
  height: 88px;
  border: 1px solid var(--vs-edge-border);
  border-radius: var(--vs-radius-md);
  background-color: var(--vs-raised);
}

.upload-item img {
  display: block;
  width: 100%;
  height: 100%;
  /* 圆角裁切放在图片上：移除按钮的命中区可以伸出缩略图而不被裁掉 */
  border-radius: calc(var(--vs-radius-md) - 1px);
  object-fit: cover;
}

.upload-remove {
  position: absolute;
  top: 4px;
  right: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background-color: color-mix(in oklab, var(--vs-ink) 72%, transparent);
  color: var(--vs-surface);
  cursor: pointer;
}

.upload-trigger {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-4);
  width: 88px;
  height: 88px;
  padding: 0;
  border: 1px dashed var(--vs-input-border);
  border-radius: var(--vs-radius-md);
  background: var(--vs-input-bg);
  color: var(--vs-ink-muted);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);
}

.upload-trigger:hover {
  border-color: color-mix(in oklab, var(--vs-accent) 44%, transparent);
  background: var(--vs-chip-bg-hover);
  color: var(--vs-ink);
}

.submit-row {
  margin-top: var(--vs-space-24);
}

@media (max-width: 767px) {
  .type-card {
    min-height: var(--vs-touch-target);
  }

  .upload-remove {
    width: 32px;
    height: 32px;
  }
}

/* 触屏上把移除按钮的命中区撑到 44px，不改变按钮本身的尺寸 */
@media (hover: none), (max-width: 767px) {
  .upload-remove::after {
    content: '';
    position: absolute;
    inset: -6px;
  }
}
</style>
