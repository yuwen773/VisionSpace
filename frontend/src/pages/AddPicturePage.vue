<template>
  <div id="addPicturePage" class="ap-page" :class="{ 'is-dark': currentTheme === 'aurora' }">
    <!-- 顶部静态光学光带：透过悬浮导航栏与 G2 卡片柔和折射 -->
    <div class="ap-ribbon" aria-hidden="true">
      <img
        :src="ribbonAsset.src"
        alt=""
        :width="ribbonAsset.width"
        :height="ribbonAsset.height"
        decoding="async"
      />
    </div>

    <div class="ap-shell">
      <!-- 顶部导航栏：返回 + 页面标题 + 目标空间 -->
      <header class="ap-header">
        <div class="ap-header__left">
          <button type="button" class="ap-back vs-focus-ring" @click="goBack">
            <ArrowLeft :size="16" aria-hidden="true" />
            <span>返回</span>
          </button>

          <div class="ap-title-group">
            <h1 class="ap-title">{{ isEdit ? '编辑作品' : '上传作品' }}</h1>
            <div class="ap-meta-pills">
              <span class="ap-pill ap-pill--accent header-space">
                <Folder :size="13" aria-hidden="true" />
                <span>{{ spaceName || '公开图库' }}</span>
              </span>
              <span class="ap-pill">JPG / PNG · ≤ 2 MB</span>
            </div>
          </div>
        </div>

        <!-- 上传方式切换（编辑已有作品前或替换图片时可见） -->
        <div
          v-if="!picture"
          class="ap-mode-switch vs-glass vs-glass-g1 vs-shadow-1"
          role="tablist"
          aria-label="上传方式"
        >
          <button
            type="button"
            role="tab"
            class="ap-mode-btn vs-focus-ring"
            :class="{ 'is-active': uploadType === 'file' }"
            :aria-selected="uploadType === 'file'"
            @click="uploadType = 'file'"
          >
            <Upload :size="15" aria-hidden="true" />
            <span>本地文件</span>
          </button>
          <button
            type="button"
            role="tab"
            class="ap-mode-btn vs-focus-ring"
            :class="{ 'is-active': uploadType === 'url' }"
            :aria-selected="uploadType === 'url'"
            @click="uploadType = 'url'"
          >
            <Link2 :size="15" aria-hidden="true" />
            <span>图片链接</span>
          </button>
        </div>
      </header>

      <!-- 主工作区：左侧预览/上传台 + 右侧作品信息表单 -->
      <div class="ap-stage" :class="{ 'has-image': !!picture }">
        <section class="ap-stage-card vs-glass vs-glass-g2 vs-shadow-2" aria-label="图片上传与预览">
          <div
            class="ap-dropzone"
            :class="{ 'is-filled': !!picture, 'is-dragover': isDragOver }"
            @dragover.prevent="onDragOver"
            @dragleave="onDragLeave"
            @drop="onDrop"
          >
            <PictureUpload
              v-if="uploadType === 'file' && !picture"
              :picture="picture"
              :spaceId="spaceId"
              :on-success="onSuccess"
              class="ap-upload"
            />
            <UrlPictureUpload
              v-else-if="uploadType === 'url' && !picture"
              :picture="picture"
              :spaceId="spaceId"
              :on-success="onSuccess"
              class="ap-upload"
            />

            <figure v-if="picture" class="ap-preview">
              <img
                :src="contentSrc(picture.url)"
                :alt="picture.name || '作品预览'"
                class="ap-preview__img"
              />
              <button
                type="button"
                class="ap-replace vs-glass vs-glass-g2 vs-shadow-1 vs-focus-ring"
                @click="changeImage"
              >
                <RefreshCw :size="14" aria-hidden="true" />
                <span>更换图片</span>
              </button>
            </figure>
          </div>

          <div class="ap-stage-foot">
            <div class="ap-specs">
              <template v-if="picture">
                <span class="ap-spec-item">{{ picture.picWidth }} × {{ picture.picHeight }}</span>
                <span class="ap-spec-dot" aria-hidden="true">·</span>
                <span class="ap-spec-item">{{ (picture.picFormat || 'IMG').toUpperCase() }}</span>
                <span class="ap-spec-dot" aria-hidden="true">·</span>
                <span class="ap-spec-item">{{ formatSize(picture.picSize || 0) }}</span>
              </template>
              <span v-else class="ap-specs-empty">
                {{
                  uploadType === 'file'
                    ? '支持拖拽或点击选择本地图片'
                    : '输入图片直链后自动拉取入库'
                }}
              </span>
            </div>

            <div v-if="picture" class="ap-quick">
              <button
                type="button"
                class="ap-quick-btn vs-focus-ring"
                title="裁剪编辑"
                @click="doEditPicture"
              >
                <Crop :size="15" aria-hidden="true" />
                <span>裁剪</span>
              </button>
              <button
                type="button"
                class="ap-quick-btn vs-focus-ring"
                title="AI 扩图"
                @click="doImagePainting"
              >
                <Scan :size="15" aria-hidden="true" />
                <span>AI 扩图</span>
              </button>
            </div>
          </div>
        </section>

        <Transition name="ap-form">
          <aside
            v-if="picture"
            class="ap-panel vs-glass vs-glass-g2 vs-shadow-2"
            aria-labelledby="ap-panel-title"
          >
            <header class="ap-panel__head">
              <h2 id="ap-panel-title" class="ap-panel__title">作品信息</h2>
              <p class="ap-panel__sub">完善名称、分类与标签，便于后续检索与整理。</p>
            </header>

            <form class="ap-form" @submit.prevent="handSubmit">
              <div class="ap-field">
                <label class="ap-field__label" for="ap-name">
                  作品名称
                  <span class="ap-required" aria-hidden="true">*</span>
                </label>
                <input
                  id="ap-name"
                  v-model="pictureForm.name"
                  type="text"
                  class="ap-input vs-focus-ring"
                  placeholder="给作品起个名字"
                  autocomplete="off"
                  required
                />
              </div>

              <div class="ap-field">
                <label class="ap-field__label" for="ap-introduction">作品简介</label>
                <textarea
                  id="ap-introduction"
                  v-model="pictureForm.introduction"
                  class="ap-input ap-textarea vs-focus-ring"
                  placeholder="记录灵感来源、拍摄场景或用途（选填）"
                  rows="3"
                ></textarea>
              </div>

              <div class="ap-field-row">
                <div class="ap-field">
                  <label class="ap-field__label" for="ap-category">分类</label>
                  <input
                    id="ap-category"
                    v-model="pictureForm.category"
                    type="text"
                    class="ap-input vs-focus-ring"
                    placeholder="选择或输入分类"
                    list="categoryList"
                    autocomplete="off"
                  />
                  <datalist id="categoryList">
                    <option v-for="cat in categoryOptions" :key="cat.value" :value="cat.value" />
                  </datalist>
                </div>

                <div class="ap-field">
                  <label class="ap-field__label" for="ap-tags">标签</label>
                  <input
                    id="ap-tags"
                    v-model="tagInput"
                    type="text"
                    class="ap-input vs-focus-ring"
                    placeholder="输入后回车添加"
                    autocomplete="off"
                    @keydown.enter.prevent="addTag"
                  />
                </div>
              </div>

              <div v-if="pictureForm.tags?.length" class="ap-tags" aria-label="已添加的标签">
                <span v-for="tag in pictureForm.tags" :key="tag" class="ap-tag">
                  <span>{{ tag }}</span>
                  <button
                    type="button"
                    class="ap-tag__remove vs-focus-ring"
                    :aria-label="`移除标签 ${tag}`"
                    @click="removeTag(tag)"
                  >
                    <X :size="12" aria-hidden="true" />
                  </button>
                </span>
              </div>

              <div class="ap-actions">
                <button
                  type="submit"
                  class="ap-btn ap-btn--primary vs-focus-ring"
                  :disabled="!pictureForm.name?.trim() || submitting"
                >
                  <span>{{ submitting ? '保存中…' : isEdit ? '保存修改' : '发布作品' }}</span>
                  <ArrowRight v-if="!submitting" :size="16" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="ap-btn ap-btn--secondary vs-focus-ring"
                  @click="goBack"
                >
                  取消
                </button>
              </div>
            </form>
          </aside>
        </Transition>
      </div>
    </div>

    <!-- 图片编辑弹窗 -->
    <ImageCropper
      ref="imageCropperRef"
      :imageUrl="contentSrc(picture?.url)"
      :picture="picture"
      :on-success="onCropperSuccess"
      :space="space"
      :spaceId="spaceId"
    />

    <!-- AI 扩图弹窗 -->
    <ImageOutPainting
      ref="imageOutPaintingRef"
      :picture="picture"
      :spaceId="spaceId"
      :space="space"
      :onSuccess="onImageOutPaintingSuccess"
    />
  </div>
</template>

<script setup lang="ts">
import PictureUpload from '@/components/PictureUpload.vue'
import UrlPictureUpload from '@/components/UrlPictureUpload.vue'
import ImageCropper from '@/components/ImageCropper.vue'
import ImageOutPainting from '@/components/ImageOutPainting.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import {
  ArrowLeft,
  ArrowRight,
  Crop,
  Folder,
  Link2,
  RefreshCw,
  Scan,
  Upload,
  X,
} from 'lucide-vue-next'
import {
  editPictureUsingPost,
  getPictureVoByIdUsingGet,
  listPictureTagCategoryUsingGet,
} from '@/api/pictureController.ts'
import { useRoute, useRouter } from 'vue-router'
import { getSpaceVoByIdUsingGet } from '@/api/spaceController.ts'
import { contentSrc, formatSize, toId } from '@/utils'
import { useTheme } from '@/composables/useTheme'
import { DS3_OPTICAL_RIBBON } from '@/assets/ds3/brandMedia'

const router = useRouter()
const route = useRoute()
const { currentTheme } = useTheme()

const ribbonAsset = computed(() =>
  currentTheme.value === 'aurora' ? DS3_OPTICAL_RIBBON.dark : DS3_OPTICAL_RIBBON.light,
)
const isEdit = computed(() => !!route.query.id)

const imageCropperRef = ref()
const imageOutPaintingRef = ref()

const uploadType = ref<'file' | 'url'>('file')
const picture = ref<API.PictureVO>()
const pictureForm = reactive<API.PictureEditRequest>({})
const space = ref<API.SpaceVO>()
const isDragOver = ref(false)
const submitting = ref(false)
const tagInput = ref('')

const spaceId = computed(() => toId(route.query?.spaceId as string | undefined))
const spaceName = ref<string>('')

const onSuccess = (newPicture: API.PictureVO) => {
  picture.value = newPicture
  pictureForm.name = newPicture.name || ''
  pictureForm.introduction = newPicture.introduction || ''
  pictureForm.category = newPicture.category || ''
  pictureForm.tags = newPicture.tags || []
  isDragOver.value = false
}

const onCropperSuccess = (newPicture: API.PictureVO) => {
  picture.value = newPicture
}

const onImageOutPaintingSuccess = (newPicture: API.PictureVO) => {
  picture.value = newPicture
}

const addTag = (e?: KeyboardEvent) => {
  if (e?.isComposing) return
  const tag = tagInput.value.trim()
  if (tag && !pictureForm.tags?.includes(tag)) {
    if (!pictureForm.tags) pictureForm.tags = []
    pictureForm.tags.push(tag)
  }
  tagInput.value = ''
}

const removeTag = (tag: string) => {
  pictureForm.tags = pictureForm.tags?.filter((t) => t !== tag)
}

const changeImage = () => {
  picture.value = undefined
  pictureForm.name = ''
  pictureForm.introduction = ''
  pictureForm.category = ''
  pictureForm.tags = []
}

const onDragOver = () => {
  isDragOver.value = true
}

const onDragLeave = (event: DragEvent) => {
  const current = event.currentTarget as HTMLElement | null
  const next = event.relatedTarget as Node | null
  if (!current || !next || !current.contains(next)) {
    isDragOver.value = false
  }
}

const onDrop = () => {
  isDragOver.value = false
}

const handSubmit = async () => {
  const pictureId = picture.value?.id
  if (!pictureId) {
    message.error('请先上传图片')
    return
  }
  if (!pictureForm.name?.trim()) {
    message.warning('请先给作品起个名字')
    return
  }
  if (submitting.value) return
  submitting.value = true
  try {
    const res = await editPictureUsingPost({
      id: pictureId,
      ...pictureForm,
      name: pictureForm.name.trim(),
    })
    if (res.data.code === 0 && res.data.data) {
      message.success(isEdit.value ? '修改成功' : '发布成功')
      await router.push(`/picture/${pictureId}`)
    } else {
      message.error('操作失败：' + res.data.message)
    }
  } catch {
    message.error('操作失败')
  } finally {
    submitting.value = false
  }
}

const categoryOptions = ref<Array<{ value: string; label: string }>>([])

const getTagCategoryOptions = async () => {
  try {
    const res = await listPictureTagCategoryUsingGet()
    if (res.data.code === 0 && res.data.data) {
      categoryOptions.value = (res.data.data.categoryList ?? []).map((data: string) => ({
        value: data,
        label: data,
      }))
    }
  } catch {
    console.error('获取标签分类列表失败')
  }
}

const getOldPicture = async () => {
  const id = route.query.id
  if (id) {
    try {
      const res = await getPictureVoByIdUsingGet({ id: toId(id as string) as number })
      if (res.data.code === 0 && res.data.data) {
        picture.value = res.data.data
        pictureForm.name = picture.value.name || ''
        pictureForm.introduction = picture.value.introduction || ''
        pictureForm.category = picture.value.category || ''
        pictureForm.tags = picture.value.tags || []
      }
    } catch {
      message.error('获取图片信息失败')
    }
  }
}

const getOldSpace = async () => {
  if (spaceId.value) {
    try {
      const res = await getSpaceVoByIdUsingGet({ id: spaceId.value as number })
      if (res.data.code === 0 && res.data.data) {
        space.value = res.data.data
        spaceName.value = res.data.data.spaceName || String(spaceId.value)
      }
    } catch {
      spaceName.value = String(spaceId.value)
    }
  }
}

const doEditPicture = () => {
  imageCropperRef.value?.openModal()
}

const doImagePainting = () => {
  imageOutPaintingRef.value?.openModal()
}

const goBack = () => {
  router.back()
}

onMounted(() => {
  void getTagCategoryOptions()
  void getOldPicture()
  void getOldSpace()
})
</script>

<style scoped lang="less">
.ap-page {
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

/* ========== 静态光学丝带背景 ========== */
.ap-ribbon {
  position: absolute;
  inset: 0 0 auto 0;
  height: 460px;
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
    opacity: 0.72;
  }
}

.ap-page.is-dark .ap-ribbon img {
  opacity: 0.56;
}

.ap-shell {
  position: relative;
  z-index: 1;
  max-width: 1200px;
  margin: 0 auto;
}

/* ========== 顶部栏 ========== */
.ap-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vs-space-16);
  flex-wrap: wrap;
  margin-bottom: var(--vs-space-24);
}

.ap-header__left {
  display: flex;
  align-items: center;
  gap: var(--vs-space-16);
  flex-wrap: wrap;
  min-width: 0;
}

.ap-back {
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
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);

  &:hover {
    background: var(--vs-chip-bg-hover);
    border-color: color-mix(in oklab, var(--vs-accent) 32%, transparent);
    color: var(--vs-accent);
  }
}

.ap-title-group {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  flex-wrap: wrap;
}

.ap-title {
  margin: 0;
  font-size: var(--vs-text-page-title);
  line-height: var(--vs-leading-page-title);
  font-weight: var(--vs-weight-semibold);
  letter-spacing: -0.02em;
  color: var(--vs-ink);
}

.ap-meta-pills {
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-8);
  flex-wrap: wrap;
}

.ap-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 12px;
  border-radius: var(--vs-radius-pill);
  border: 1px solid var(--vs-chip-border);
  background: var(--vs-chip-bg);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  font-variant-numeric: tabular-nums;
}

.ap-pill--accent {
  background: var(--vs-accent-soft);
  border-color: color-mix(in oklab, var(--vs-accent) 22%, transparent);
  color: var(--vs-accent);
}

/* ========== 模式切换胶囊 ========== */
.ap-mode-switch {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: var(--vs-radius-pill);
}

.ap-mode-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  transition:
    background var(--vs-duration-state) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    box-shadow var(--vs-duration-state) var(--vs-ease-out);

  &:hover {
    color: var(--vs-ink);
  }

  &.is-active {
    background: var(--vs-chip-selected-bg);
    color: var(--vs-chip-selected-ink);
    font-weight: var(--vs-weight-semibold);
    box-shadow: var(--vs-chip-selected-shadow);
  }
}

/* ========== 主工作区 ========== */
.ap-stage {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--vs-space-24);
  align-items: start;
}

.ap-stage.has-image {
  grid-template-columns: minmax(0, 1.38fr) minmax(340px, 0.88fr);
}

.ap-stage-card {
  border-radius: var(--vs-radius-xl);
  padding: var(--vs-space-20);
  min-width: 0;
}

.ap-dropzone {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: clamp(360px, 54vh, 560px);
  padding: var(--vs-space-24);
  border-radius: var(--vs-radius-lg);
  border: 1.5px dashed color-mix(in oklab, var(--vs-control-border) 52%, transparent);
  background: color-mix(in oklab, var(--vs-surface) 44%, transparent);
  transition:
    border-color var(--vs-duration-state) var(--vs-ease-out),
    background-color var(--vs-duration-state) var(--vs-ease-out),
    box-shadow var(--vs-duration-state) var(--vs-ease-out);

  &:hover {
    border-color: color-mix(in oklab, var(--vs-accent) 48%, transparent);
    background: color-mix(in oklab, var(--vs-accent-soft) 24%, transparent);
  }

  &.is-dragover {
    border-color: var(--vs-accent);
    background: color-mix(in oklab, var(--vs-accent-soft) 45%, transparent);
    box-shadow: 0 0 0 3px var(--vs-focus-halo);
  }

  &.is-filled {
    min-height: 0;
    padding: var(--vs-space-16);
    border-style: solid;
    border-color: var(--vs-rule);
    background: color-mix(in oklab, var(--vs-canvas) 62%, transparent);

    &:hover {
      border-color: var(--vs-rule);
      background: color-mix(in oklab, var(--vs-canvas) 62%, transparent);
    }
  }
}

.ap-upload {
  width: 100%;
  height: 100%;
}

.ap-preview {
  position: relative;
  margin: 0;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ap-preview__img {
  display: block;
  max-width: 100%;
  max-height: clamp(320px, 58vh, 580px);
  width: auto;
  height: auto;
  border-radius: var(--vs-radius-md);
  object-fit: contain;
  box-shadow: var(--vs-shadow-s2);
}

.ap-replace {
  position: absolute;
  right: 12px;
  bottom: 12px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 14px;
  border-radius: var(--vs-radius-pill);
  color: var(--vs-ink);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  transition:
    color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);

  &:hover {
    color: var(--vs-accent);
    transform: translateY(-1px);
  }
}

.ap-stage-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vs-space-12);
  flex-wrap: wrap;
  padding: var(--vs-space-16) var(--vs-space-4) 0;
}

.ap-specs {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
  font-variant-numeric: tabular-nums;
}

.ap-spec-item {
  font-family: var(--vs-font-mono);
  font-size: 12px;
  color: var(--vs-ink);
}

.ap-spec-dot {
  color: var(--vs-ink-muted);
}

.ap-specs-empty {
  color: var(--vs-ink-muted);
}

.ap-quick {
  display: flex;
  align-items: center;
  gap: var(--vs-space-8);
}

.ap-quick-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 14px;
  border: 1px solid var(--vs-chip-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-chip-bg);
  color: var(--vs-ink);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
  box-shadow: var(--vs-chip-shadow);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);

  &:hover {
    background: var(--vs-chip-bg-hover);
    border-color: color-mix(in oklab, var(--vs-accent) 34%, transparent);
    color: var(--vs-accent);
  }
}

/* ========== 右侧表单卡片 ========== */
.ap-panel {
  position: sticky;
  top: calc(var(--shell-header-offset, 72px) + var(--vs-space-16));
  border-radius: var(--vs-radius-xl);
  padding: var(--vs-space-24);
}

.ap-panel__head {
  padding-bottom: var(--vs-space-16);
  border-bottom: 1px solid var(--vs-rule);
}

.ap-panel__title {
  margin: 0 0 4px;
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.ap-panel__sub {
  margin: 0;
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  color: var(--vs-ink-muted);
}

.ap-form {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-16);
  padding-top: var(--vs-space-20);
}

.ap-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.ap-field__label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--vs-text-control);
  line-height: var(--vs-leading-control);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink);
}

.ap-required {
  color: var(--vs-danger);
}

.ap-input {
  width: 100%;
  min-height: var(--vs-control-height-input);
  padding: 10px 14px;
  border: 1px solid var(--vs-input-border);
  border-radius: var(--vs-radius-md);
  background: var(--vs-input-bg);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  box-shadow: var(--vs-input-shadow);
  transition:
    border-color var(--vs-duration-hover) var(--vs-ease-out),
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    box-shadow var(--vs-duration-focus) var(--vs-ease-out);

  &::placeholder {
    color: var(--vs-ink-placeholder);
  }

  &:hover {
    border-color: color-mix(in oklab, var(--vs-accent) 42%, transparent);
    background: var(--vs-surface);
  }

  &:focus {
    border-color: var(--vs-accent);
    background: var(--vs-surface);
    box-shadow: 0 0 0 3px var(--vs-focus-halo);
  }
}

.ap-textarea {
  min-height: 92px;
  resize: vertical;
}

.ap-field-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--vs-space-12);
}

.ap-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--vs-space-8);
}

.ap-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 6px 4px 12px;
  border-radius: var(--vs-radius-pill);
  background: var(--vs-accent-soft);
  border: 1px solid color-mix(in oklab, var(--vs-accent) 22%, transparent);
  color: var(--vs-accent);
  font-size: var(--vs-text-caption);
  font-weight: var(--vs-weight-medium);
}

.ap-tag__remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  color: var(--vs-accent);
  cursor: pointer;
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out);

  &:hover {
    background: color-mix(in oklab, var(--vs-danger) 14%, transparent);
    color: var(--vs-danger);
  }
}

.ap-actions {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  padding-top: var(--vs-space-8);
}

.ap-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: var(--vs-touch-target);
  padding: 0 var(--vs-space-20);
  border-radius: var(--vs-radius-md);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-medium);
  cursor: pointer;
  transition:
    background var(--vs-duration-state) var(--vs-ease-out),
    border-color var(--vs-duration-state) var(--vs-ease-out),
    color var(--vs-duration-hover) var(--vs-ease-out),
    transform var(--vs-duration-pressed) var(--vs-ease-out);
}

.ap-btn--primary {
  flex: 1;
  border: 0;
  background: var(--vs-cta-bg);
  color: var(--vs-ink-on-accent);
  box-shadow: var(--vs-cta-shadow);

  &:hover:not(:disabled) {
    background: var(--vs-cta-bg-hover);
    transform: translateY(-0.5px);
  }

  &:active:not(:disabled) {
    background: var(--vs-accent-pressed);
    transform: translateY(0.5px);
  }

  &:disabled {
    background: var(--vs-raised);
    color: var(--vs-ink-disabled);
    box-shadow: none;
    cursor: not-allowed;
  }
}

.ap-btn--secondary {
  border: 1px solid var(--vs-chip-border);
  background: var(--vs-chip-bg);
  color: var(--vs-ink);
  box-shadow: var(--vs-chip-shadow);

  &:hover {
    background: var(--vs-chip-bg-hover);
    border-color: color-mix(in oklab, var(--vs-accent) 30%, transparent);
  }
}

/* 面板过渡 */
.ap-form-enter-active,
.ap-form-leave-active {
  transition:
    opacity var(--vs-duration-overlay-in) var(--vs-ease-out),
    transform var(--vs-duration-overlay-in) var(--vs-ease-out);
}

.ap-form-enter-from,
.ap-form-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (prefers-reduced-motion: reduce) {
  .ap-form-enter-active,
  .ap-form-leave-active {
    transition-duration: 1ms;
  }
}

@media (max-width: 1024px) {
  .ap-stage.has-image {
    grid-template-columns: 1fr;
  }

  .ap-panel {
    position: static;
  }
}

@media (max-width: 640px) {
  .ap-page {
    padding: calc(var(--shell-header-offset, 72px) + var(--vs-space-16)) var(--vs-space-16)
      var(--vs-space-48);
  }

  .ap-stage-card,
  .ap-panel {
    padding: var(--vs-space-16);
    border-radius: var(--vs-radius-lg);
  }

  .ap-dropzone {
    min-height: 280px;
    padding: var(--vs-space-16);
  }

  .ap-field-row {
    grid-template-columns: 1fr;
  }

  .ap-actions {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
