<template>
  <div class="url-picture-upload">
    <div class="ap-url-inner">
      <span class="ap-url-mark" aria-hidden="true">
        <Link2 :size="26" :stroke-width="1.6" />
      </span>

      <div class="ap-url-copy">
        <p class="ap-url-title">通过图片链接导入</p>
        <p class="ap-url-hint">粘贴可公开访问的 JPG / PNG 图片地址，系统将自动拉取并保存。</p>
      </div>

      <div class="ap-url-row">
        <label class="ap-url-label" for="ap-url-input">图片地址</label>
        <div class="ap-url-field">
          <input
            id="ap-url-input"
            v-model="fileUrl"
            type="url"
            class="ap-url-input vs-focus-ring"
            placeholder="https://example.com/image.jpg"
            autocomplete="off"
            autocapitalize="none"
            spellcheck="false"
            :aria-invalid="error ? 'true' : undefined"
            :aria-describedby="error ? 'ap-url-error' : undefined"
            @input="error = undefined"
            @keydown.enter.prevent="handleUpload"
          />
          <button
            type="button"
            class="ap-url-submit vs-focus-ring"
            :disabled="!fileUrl?.trim() || loading"
            @click="handleUpload"
          >
            <span>{{ loading ? '导入中…' : '导入图片' }}</span>
            <ArrowRight v-if="!loading" :size="16" aria-hidden="true" />
          </button>
        </div>
      </div>

      <p v-if="error" id="ap-url-error" class="ap-url-error" role="alert">{{ error }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { message } from 'ant-design-vue'
import { ArrowRight, Link2 } from 'lucide-vue-next'
import { uploadPictureByUrlUsingPost } from '@/api/pictureController.ts'
import { toId } from '@/utils'

interface Props {
  picture?: API.PictureVO
  onSuccess?: (newPicture: API.PictureVO) => void
  spaceId?: string | number
}

const props = defineProps<Props>()
const fileUrl = ref<string>()
const loading = ref<boolean>(false)
const error = ref<string>()

const handleUpload = async () => {
  if (!fileUrl.value?.trim()) {
    error.value = '请输入图片链接'
    return
  }

  error.value = undefined
  loading.value = true

  try {
    const params: API.PictureUploadRequest = { fileUrl: fileUrl.value.trim() }
    if (props.picture?.id) {
      params.id = props.picture.id
    }
    const spaceId = toId(props.spaceId)
    if (spaceId !== undefined) {
      params.spaceId = spaceId
    }

    const res = await uploadPictureByUrlUsingPost(params)
    if (res.data.code === 0 && res.data.data) {
      message.success('图片导入成功')
      props.onSuccess?.(res.data.data)
    } else {
      error.value = res.data.message || '导入失败，请检查链接是否有效'
    }
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : '图片导入失败'
    message.error('图片导入失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="less">
.url-picture-upload {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--vs-space-16);
}

.ap-url-inner {
  width: 100%;
  max-width: 540px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--vs-space-20);
  text-align: center;
}

.ap-url-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: var(--vs-radius-pill);
  border: 1px solid var(--vs-chip-border);
  background: var(--vs-chip-bg);
  color: var(--vs-accent);
  box-shadow: var(--vs-chip-shadow);
}

.ap-url-copy {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ap-url-title {
  margin: 0;
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.ap-url-hint {
  margin: 0;
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  color: var(--vs-ink-muted);
}

.ap-url-row {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: left;
}

.ap-url-label {
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink);
}

.ap-url-field {
  display: flex;
  align-items: stretch;
  gap: var(--vs-space-12);
}

.ap-url-input {
  flex: 1;
  min-width: 0;
  min-height: var(--vs-touch-target);
  padding: 0 14px;
  border: 1px solid var(--vs-input-border);
  border-radius: var(--vs-radius-md);
  background: var(--vs-input-bg);
  color: var(--vs-ink);
  font-family: var(--vs-font-mono);
  font-size: var(--vs-text-code);
  box-shadow: var(--vs-input-shadow);
  transition:
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    box-shadow var(--vs-duration-focus) var(--vs-ease-out);

  &::placeholder {
    color: var(--vs-ink-placeholder);
  }

  &:focus {
    border-color: var(--vs-accent);
    background: var(--vs-surface);
    box-shadow: 0 0 0 3px var(--vs-focus-halo);
  }
}

.ap-url-submit {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: var(--vs-touch-target);
  padding: 0 var(--vs-space-20);
  border: 0;
  border-radius: var(--vs-radius-md);
  background: var(--vs-cta-bg);
  color: var(--vs-ink-on-accent);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  box-shadow: var(--vs-cta-shadow);
  cursor: pointer;
  transition:
    background var(--vs-duration-state) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);

  &:hover:not(:disabled) {
    background: var(--vs-cta-bg-hover);
    transform: translateY(-0.5px);
  }

  &:disabled {
    background: var(--vs-raised);
    color: var(--vs-ink-disabled);
    box-shadow: none;
    cursor: not-allowed;
  }
}

.ap-url-error {
  width: 100%;
  margin: 0;
  text-align: left;
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  color: var(--vs-danger);
}

@media (max-width: 520px) {
  .ap-url-field {
    flex-direction: column;
  }
}
</style>
