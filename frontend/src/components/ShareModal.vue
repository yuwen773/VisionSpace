<template>
  <a-modal
    v-model:open="visible"
    :title="null"
    :footer="null"
    :closable="true"
    :width="'min(460px, calc(100vw - 24px))'"
    centered
    wrap-class-name="vs-share-modal-wrap"
    @cancel="closeModal"
  >
    <div class="share-content">
      <header class="share-header">
        <span class="header-badge" aria-hidden="true">
          <Share2 :size="18" />
        </span>
        <h3 class="header-title">{{ title }}</h3>
      </header>

      <!-- 分享链接 -->
      <section class="share-section" aria-label="分享链接">
        <div class="section-label">
          <Link :size="16" aria-hidden="true" />
          <span>复制分享链接</span>
        </div>
        <div class="link-wrapper">
          <a-typography-link
            :copyable="{ text: link, tooltips: ['复制', '已复制'] }"
            class="share-link"
          >
            {{ truncateLink(link) }}
          </a-typography-link>
        </div>
      </section>

      <!-- 二维码（固定浅色底衬，保证深色主题下扫码可读） -->
      <section class="share-section" aria-label="扫码查看">
        <div class="section-label">
          <Smartphone :size="16" aria-hidden="true" />
          <span>手机扫码查看</span>
        </div>
        <div class="qrcode-wrapper">
          <div class="qrcode-plate" data-theme="pop">
            <a-qrcode :value="link" :size="184" :status="visible ? 'active' : 'inactive'" />
          </div>
        </div>
      </section>

      <footer class="share-footer">
        <Lightbulb :size="14" class="footer-icon" aria-hidden="true" />
        <span class="footer-text">分享给好友，一起欣赏精彩图片</span>
      </footer>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Share2, Link, Smartphone, Lightbulb } from 'lucide-vue-next'

interface Props {
  link: string
  title: string
}

withDefaults(defineProps<Props>(), {
  title: '分享图片',
  link: '',
})

const visible = ref<boolean>(false)

const truncateLink = (url: string) => {
  if (url.length > 50) {
    return url.substring(0, 25) + '...' + url.substring(url.length - 20)
  }
  return url
}

const openModal = () => {
  visible.value = true
}

const closeModal = () => {
  visible.value = false
}

defineExpose({
  openModal,
})
</script>

<style scoped>
.share-content {
  padding: var(--vs-space-8) 0 0;
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
}

.share-header {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  margin-bottom: var(--vs-space-24);
  padding-bottom: var(--vs-space-16);
  padding-right: 32px;
  border-bottom: 1px solid var(--vs-rule);
}

.header-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--vs-radius-md);
  background: var(--vs-accent-soft);
  color: var(--vs-accent);
  flex-shrink: 0;
}

.header-title {
  margin: 0;
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.share-section {
  margin-bottom: var(--vs-space-20);
}

.section-label {
  display: inline-flex;
  align-items: center;
  gap: var(--vs-space-8);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  font-weight: var(--vs-weight-medium);
  color: var(--vs-ink);
  margin-bottom: var(--vs-space-8);
}

.link-wrapper {
  padding: var(--vs-space-12) var(--vs-space-16);
  background: var(--vs-surface);
  border: 1px solid var(--vs-rule);
  border-radius: var(--vs-radius-md);
}

.share-link {
  font-family: var(--vs-font-mono);
  font-size: var(--vs-text-code);
  line-height: var(--vs-leading-code);
  color: var(--vs-accent);
  word-break: break-all;
}

.share-link:hover {
  color: var(--vs-accent-hover);
}

.qrcode-wrapper {
  display: flex;
  justify-content: center;
  padding: var(--vs-space-20);
  background: var(--vs-raised);
  border: 1px solid var(--vs-rule);
  border-radius: var(--vs-radius-lg);
}

.qrcode-plate {
  display: inline-flex;
  padding: var(--vs-space-12);
  border-radius: var(--vs-radius-md);
  background: var(--vs-surface);
  border: 1px solid var(--vs-rule);
  box-shadow: var(--vs-shadow-s1);
}

.qrcode-plate :deep(.ant-qrcode) {
  border: none;
  padding: 0;
  background: transparent;
}

.share-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--vs-space-8);
  margin-top: var(--vs-space-16);
  padding-top: var(--vs-space-16);
  border-top: 1px solid var(--vs-rule);
  color: var(--vs-ink-muted);
}

.footer-icon {
  flex-shrink: 0;
}

.footer-text {
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

@media (max-width: 480px) {
  .qrcode-wrapper {
    padding: var(--vs-space-16);
  }

  .qrcode-plate :deep(.ant-qrcode canvas) {
    width: 156px !important;
    height: 156px !important;
  }
}

@media (forced-colors: active) {
  .link-wrapper,
  .qrcode-wrapper,
  .qrcode-plate {
    border-color: CanvasText;
  }
}
</style>
