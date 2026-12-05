<template>
  <a-modal
    v-model:open="visible"
    title="批量编辑图片"
    :footer="null"
    :width="'min(480px, calc(100vw - 24px))'"
    centered
    @cancel="closeModal"
  >
    <p class="batch-hint">对当前页面已选中的 {{ pictureList?.length ?? 0 }} 张图片生效</p>
    <a-form name="batch-edit-picture" layout="vertical" :model="formData" @finish="handSubmit">
      <a-form-item name="category" label="分类">
        <a-auto-complete
          v-model:value="formData.category"
          placeholder="请输入或选择分类"
          :options="categoryOptions"
          allow-clear
        />
      </a-form-item>
      <a-form-item name="tags" label="标签">
        <a-select
          v-model:value="formData.tags"
          placeholder="请输入或选择标签"
          mode="tags"
          :options="tagOptions"
          allow-clear
        />
      </a-form-item>
      <a-form-item name="nameRule" label="命名规则">
        <a-input
          v-model:value="formData.nameRule"
          placeholder="请输入命名规则，输入 {序号} 可动态生成"
          allow-clear
        />
      </a-form-item>
      <div class="batch-actions">
        <a-button @click="closeModal">取消</a-button>
        <a-button type="primary" html-type="submit" :loading="submitting">保存修改</a-button>
      </div>
    </a-form>
  </a-modal>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import {
  editPictureByBatchUsingPost,
  listPictureTagCategoryUsingGet,
} from '@/api/pictureController.ts'
import { toApiLongId } from '@/utils'

interface Props {
  pictureList: API.PictureVO[]
  spaceId: number | string
  onSuccess: () => void
}

const props = withDefaults(defineProps<Props>(), {})

const visible = ref<boolean>(false)
const submitting = ref<boolean>(false)

const openModal = () => {
  visible.value = true
}

const closeModal = () => {
  visible.value = false
}

defineExpose({
  openModal,
})

const formData = reactive<API.PictureEditByBatchRequest>({
  category: '',
  tags: [],
  nameRule: '',
})

const handSubmit = async (value: API.PictureEditByBatchRequest) => {
  if (!props.pictureList || props.pictureList.length === 0) {
    message.warning('未选择批量操作的图片，请重新操作')
    return
  }
  const pictureIdList = props.pictureList
    .map((picture) => (picture.id !== undefined ? toApiLongId(picture.id) : undefined))
    .filter((id): id is number => id !== undefined)
  if (pictureIdList.length === 0) {
    message.warning('未选择批量操作的图片，请重新操作')
    return
  }
  submitting.value = true
  try {
    const res = await editPictureByBatchUsingPost({
      ...value,
      spaceId: toApiLongId(props.spaceId),
      pictureIdList,
    })
    if (res.data.code === 0 && res.data.data) {
      message.success('批量操作成功')
      closeModal()
      props.onSuccess?.()
    } else {
      message.error('批量操作失败，' + (res.data.message || '请稍后重试'))
    }
  } catch {
    message.error('批量操作失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}

const categoryOptions = ref<{ value: string; label: string }[]>([])
const tagOptions = ref<{ value: string; label: string }[]>([])

const getTagCategoryOptions = async () => {
  try {
    const res = await listPictureTagCategoryUsingGet()
    if (res.data.code === 0 && res.data.data) {
      categoryOptions.value = (res.data.data.categoryList ?? []).map((data: string) => ({
        value: data,
        label: data,
      }))
      tagOptions.value = (res.data.data.tagList ?? []).map((data: string) => ({
        value: data,
        label: data,
      }))
    } else {
      message.error('获取标签分类列表失败')
    }
  } catch {
    message.error('获取标签分类列表失败')
  }
}

onMounted(() => {
  getTagCategoryOptions()
})
</script>

<style scoped>
.batch-hint {
  margin: 0 0 var(--vs-space-16) 0;
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  color: var(--vs-ink-muted);
}

.batch-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--vs-space-8);
  padding-top: var(--vs-space-12);
  border-top: 1px solid var(--vs-rule);
}
</style>
