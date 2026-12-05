<template>
  <div class="picture-upload">
    <a-upload
      list-type="picture-card"
      :show-upload-list="false"
      :custom-request="handleUpload"
      :before-upload="beforeUpload"
      class="ap-uploader"
    >
      <div class="ap-uploader-empty">
        <span class="ap-uploader-mark" :class="{ 'is-loading': loading }" aria-hidden="true">
          <LoadingOutlined v-if="loading" class="ap-spin" />
          <UploadCloud v-else :size="28" :stroke-width="1.6" />
        </span>
        <span class="ap-uploader-main">{{
          loading ? '正在上传图片…' : '拖入图片，或点击选择文件'
        }}</span>
        <span class="ap-uploader-sub">
          {{ loading ? '上传完成后即可补充作品信息' : '支持 JPG / PNG 格式，单张不超过 2 MB' }}
        </span>
      </div>
    </a-upload>
  </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import { LoadingOutlined } from '@ant-design/icons-vue'
import { UploadCloud } from 'lucide-vue-next'
import { message } from 'ant-design-vue'
import type { UploadProps } from 'ant-design-vue'
import { uploadPictureUsingPost } from '@/api/pictureController.ts'
import { toId } from '@/utils'

interface Props {
  picture?: API.PictureVO
  onSuccess?: (newPicture: API.PictureVO) => void
  spaceId?: number | string
}

const props = defineProps<Props>()

const loading = ref<boolean>(false)

const handleUpload = async ({ file }: { file: File }) => {
  loading.value = true
  try {
    const params: API.PictureUploadRequest = props.picture ? { id: props.picture.id } : {}
    const spaceId = toId(props.spaceId)
    if (spaceId !== undefined) {
      params.spaceId = spaceId
    }
    const res = await uploadPictureUsingPost({ pictureUploadRequest: params }, file)
    if (res.data.code === 0 && res.data.data) {
      message.success('图片上传成功')
      props.onSuccess?.(res.data.data)
    } else {
      message.error(res.data.message || '上传失败')
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '未知错误'
    message.error('图片上传失败：' + msg)
  } finally {
    loading.value = false
  }
}

const beforeUpload = (file: NonNullable<UploadProps['fileList']>[number]) => {
  const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png'
  if (!isJpgOrPng) {
    message.error('仅支持 JPG / PNG 格式的图片')
  }
  const isLt2M = (file.size ?? 0) / 1024 / 1024 < 2
  if (!isLt2M) {
    message.error('图片大小不能超过 2MB')
  }
  return isJpgOrPng && isLt2M
}
</script>

<style scoped lang="less">
.picture-upload {
  width: 100%;
  height: 100%;
  display: flex;
}

.ap-uploader {
  width: 100% !important;
  height: 100% !important;

  :deep(.ant-upload-wrapper),
  :deep(.ant-upload-list) {
    width: 100%;
    height: 100%;
  }

  :deep(.ant-upload),
  :deep(.ant-upload.ant-upload-select),
  :deep(.ant-upload-wrapper.ant-upload-picture-card-wrapper .ant-upload.ant-upload-select) {
    width: 100% !important;
    height: 100% !important;
    min-height: clamp(280px, 42vh, 460px);
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    border-radius: 0 !important;
    background: transparent !important;
    box-shadow: none !important;
    overflow: visible;

    &:hover {
      border: 0 !important;
      background: transparent !important;
      box-shadow: none !important;
      transform: none !important;
    }
  }
}

.ap-uploader-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-12);
  width: 100%;
  height: 100%;
  min-height: clamp(280px, 42vh, 460px);
  padding: var(--vs-space-24);
  text-align: center;
  cursor: pointer;
}

.ap-uploader-mark {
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
  transition:
    background-color var(--vs-duration-state) var(--vs-ease-out),
    border-color var(--vs-duration-state) var(--vs-ease-out),
    transform var(--vs-duration-state) var(--vs-ease-out);
}

.ap-uploader:hover .ap-uploader-mark {
  background: var(--vs-accent-soft);
  border-color: color-mix(in oklab, var(--vs-accent) 36%, transparent);
  transform: translateY(-2px);
}

.ap-uploader-mark.is-loading {
  background: var(--vs-accent-soft);
  border-color: color-mix(in oklab, var(--vs-accent) 40%, transparent);
}

.ap-spin {
  font-size: 24px;
}

.ap-uploader-main {
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.ap-uploader-sub {
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  color: var(--vs-ink-muted);
}

@media (max-width: 480px) {
  .ap-uploader-empty,
  .ap-uploader :deep(.ant-upload.ant-upload-select) {
    min-height: 240px;
  }
}
</style>
