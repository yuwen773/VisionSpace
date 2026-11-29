<script setup lang="ts">
/**
 * DS3 共享 UI 基础件预览页（仅开发环境注册）。
 *
 * 用途：在不迁移任何业务页面的前提下，提供一个可截图、可键盘走查的现场，
 * 覆盖 VDS-31 的验收项：令牌、双主题、G0–G3 材质、antd 浮层、控件状态、
 * 图片卡/骨架/空态/错误态。
 *
 * 不连接后端、不写入 localStorage 之外的状态、不引用业务数据。
 * 生产构建里该路由与它引入的所有资源都会被剔除（见 router 的 DEV 分支）。
 */
import { computed, ref } from 'vue'
import {
  Button as AButton,
  Checkbox as ACheckbox,
  Drawer as ADrawer,
  Dropdown as ADropdown,
  Input as AInput,
  Menu as AMenu,
  MenuItem as AMenuItem,
  Modal as AModal,
  Select as ASelect,
  SelectOption as ASelectOption,
  Switch as ASwitch,
  Tooltip as ATooltip,
  message,
} from 'ant-design-vue'
import VsGlassSurface from '@/components/ui/VsGlassSurface.vue'
import VsFilterChip from '@/components/ui/VsFilterChip.vue'
import VsImageCard from '@/components/ui/VsImageCard.vue'
import VsSkeleton from '@/components/ui/VsSkeleton.vue'
import VsEmptyState from '@/components/ui/VsEmptyState.vue'
import VsErrorState from '@/components/ui/VsErrorState.vue'
import { useTheme } from '@/composables/useTheme'

const { currentTheme, toggleTheme } = useTheme()

const chips = ref([
  { label: '全部', count: 128, selected: true, disabled: false },
  { label: '风景', count: 42, selected: false, disabled: false },
  { label: '建筑', count: 17, selected: false, disabled: false },
  { label: '不可用', count: undefined, selected: false, disabled: true },
])

const selectValue = ref<string>('a')
const keyword = ref('')
const switchOn = ref(true)
const checked = ref(true)
const modalOpen = ref(false)
const drawerOpen = ref(false)
const retrying = ref(false)

const glassLevels = [
  { level: 'g0' as const, label: 'G0 Solid', usage: '内容、表格、工作台' },
  { level: 'g1' as const, label: 'G1 Soft Glass', usage: '导航、搜索、工具条' },
  { level: 'g2' as const, label: 'G2 Frosted Glass', usage: '菜单、浮层、Composer' },
  { level: 'g3' as const, label: 'G3 Liquid Glass', usage: '品牌艺术、装饰、单个重点交互' },
]

const colorRoles = [
  { name: 'canvas', token: '--vs-canvas', label: '画布' },
  { name: 'surface', token: '--vs-surface', label: '表面' },
  { name: 'raised', token: '--vs-raised', label: '提升面' },
  { name: 'ink', token: '--vs-ink', label: '文字' },
  { name: 'ink-muted', token: '--vs-ink-muted', label: '次要文字' },
  { name: 'ink-placeholder', token: '--vs-ink-placeholder', label: '占位文字' },
  { name: 'ink-disabled', token: '--vs-ink-disabled', label: '禁用文字' },
  { name: 'rule', token: '--vs-rule', label: '装饰分割' },
  { name: 'control-border', token: '--vs-control-border', label: '控件边界' },
  { name: 'accent', token: '--vs-accent', label: '强调' },
  { name: 'accent-hover', token: '--vs-accent-hover', label: '强调 hover' },
  { name: 'accent-pressed', token: '--vs-accent-pressed', label: '强调 pressed' },
  { name: 'accent-soft', token: '--vs-accent-soft', label: '强调浅底' },
  { name: 'focus', token: '--vs-focus', label: '焦点' },
  { name: 'success', token: '--vs-success', label: '成功' },
  { name: 'warning', token: '--vs-warning', label: '警告' },
  { name: 'danger', token: '--vs-danger', label: '危险' },
  { name: 'info', token: '--vs-info', label: '信息' },
]

const typeScale = [
  { name: 'hero', size: '--vs-text-hero', line: '--vs-leading-hero', weight: 600, label: 'Hero' },
  {
    name: 'page-title',
    size: '--vs-text-page-title',
    line: '--vs-leading-page-title',
    weight: 600,
    label: '页面标题',
  },
  {
    name: 'section-title',
    size: '--vs-text-section-title',
    line: '--vs-leading-section-title',
    weight: 600,
    label: '区块标题',
  },
  {
    name: 'title',
    size: '--vs-text-title',
    line: '--vs-leading-title',
    weight: 600,
    label: '标题',
  },
  {
    name: 'body-large',
    size: '--vs-text-body-large',
    line: '--vs-leading-body-large',
    weight: 400,
    label: '长正文',
  },
  { name: 'body', size: '--vs-text-body', line: '--vs-leading-body', weight: 400, label: '正文' },
  {
    name: 'control',
    size: '--vs-text-control',
    line: '--vs-leading-control',
    weight: 500,
    label: '控件',
  },
  {
    name: 'caption',
    size: '--vs-text-caption',
    line: '--vs-leading-caption',
    weight: 400,
    label: '辅助',
  },
]

const radiusScale = ['none', 'xs', 'sm', 'md', 'lg', 'xl', 'brand', 'pill'] as const

const toggleChip = (index: number) => {
  const chip = chips.value[index]
  if (chip.disabled) return
  chip.selected = !chip.selected
}

const onRetry = () => {
  retrying.value = true
  window.setTimeout(() => (retrying.value = false), 1200)
}

// 演示用：明确是假文件名，避免让人以为是真实采集内容
const demoImage = '/logo.svg'
const brokenImage = '/not-found-demo-image.png'

const themeLabel = computed(() => (currentTheme.value === 'pop' ? '紫漾（light）' : '极光（dark）'))
</script>

<template>
  <div class="ds3-page">
    <header class="ds3-page__header">
      <div>
        <p class="ds3-page__eyebrow">VDS-31 · 仅开发环境</p>
        <h1 class="ds3-page__title">DS3 共享 UI 基础件</h1>
        <p class="ds3-page__note">
          当前主题：{{ themeLabel }}。本页只用于视觉验收与键盘走查，不迁移业务页面。
        </p>
      </div>
      <AButton data-testid="theme-toggle" @click="toggleTheme">切换主题</AButton>
    </header>

    <!-- ================= 令牌 ================= -->
    <section id="tokens" class="ds3-section" data-shot="tokens">
      <h2 class="ds3-section__title">语义令牌</h2>
      <div class="ds3-swatches">
        <div v-for="role in colorRoles" :key="role.name" class="ds3-swatch">
          <span class="ds3-swatch__chip" :style="{ backgroundColor: `var(${role.token})` }" />
          <span class="ds3-swatch__label">{{ role.label }}</span>
          <code class="ds3-swatch__token">{{ role.token }}</code>
        </div>
      </div>

      <h3 class="ds3-subtitle">字阶</h3>
      <ul class="ds3-type">
        <li v-for="t in typeScale" :key="t.name" class="ds3-type__row">
          <span
            :style="{
              fontSize: `var(${t.size})`,
              lineHeight: `var(${t.line})`,
              fontWeight: String(t.weight),
            }"
            >VisionSpace 视觉创作空间</span
          >
          <code>{{ t.label }} · var({{ t.size }})</code>
        </li>
      </ul>

      <h3 class="ds3-subtitle">圆角</h3>
      <div class="ds3-radii">
        <div v-for="r in radiusScale" :key="r" class="ds3-radius">
          <span class="ds3-radius__box" :style="{ borderRadius: `var(--vs-radius-${r})` }" />
          <code>{{ r }}</code>
        </div>
      </div>

      <h3 class="ds3-subtitle">阴影</h3>
      <div class="ds3-shadows">
        <div v-for="s in [0, 1, 2, 3]" :key="s" class="ds3-shadow" :class="`vs-shadow-${s}`">
          S{{ s }}
        </div>
      </div>
    </section>

    <!-- ================= 材质 ================= -->
    <section id="glass" class="ds3-section" data-shot="glass">
      <h2 class="ds3-section__title">材质 G0–G3（最差底图）</h2>
      <p class="ds3-section__lead">
        底图是程序化生成的高频高对比图案，比真实照片更严苛，用于取最差情况。G3 上不放文字： 按 Gate
        A 裁决，浅色主题下 G3 在复杂底图上最差 2.95:1，低于 3:1，任何字号都不合规。
      </p>
      <div class="ds3-glass-stage">
        <div v-for="g in glassLevels" :key="g.level" class="ds3-glass-cell">
          <VsGlassSurface
            :level="g.level"
            :shadow="2"
            :plate="g.level === 'g3'"
            class="ds3-glass-card"
          >
            <p class="ds3-glass-card__title">{{ g.label }}</p>
            <p v-if="g.level !== 'g3'" class="ds3-glass-card__body">
              正文 14/22 在复杂底图上的可读性
            </p>
            <p v-else class="ds3-glass-card__body">此卡片内容位于实体底板上，非直接压在 G3 上</p>
          </VsGlassSurface>
          <p class="ds3-glass-cell__usage">{{ g.usage }}</p>
        </div>
      </div>
      <p class="ds3-section__lead">不支持 backdrop-filter 时的回退（强制实体化）：</p>
      <div class="ds3-glass-stage ds3-glass-stage--fallback">
        <VsGlassSurface level="g3" solid class="ds3-glass-card">
          <p class="ds3-glass-card__title">G3 → 实体回退</p>
          <p class="ds3-glass-card__body">solid 模式，文字对比度回到 4.5:1 以上</p>
        </VsGlassSurface>
      </div>
    </section>

    <!-- ================= 控件 ================= -->
    <section id="controls" class="ds3-section" data-shot="controls">
      <h2 class="ds3-section__title">控件与状态</h2>

      <h3 class="ds3-subtitle">Button（antd + 令牌）</h3>
      <div class="ds3-row">
        <AButton type="primary" data-testid="btn-primary">主要操作</AButton>
        <AButton>次要操作</AButton>
        <AButton danger>危险操作</AButton>
        <AButton disabled>禁用</AButton>
        <AButton loading>加载中</AButton>
        <AButton type="text">文本按钮</AButton>
      </div>

      <h3 class="ds3-subtitle">Input / Search</h3>
      <div class="ds3-row ds3-row--wide">
        <AInput v-model:value="keyword" placeholder="搜索作品、空间或用户" allow-clear />
        <AInput v-model:value="keyword" placeholder="禁用输入" disabled />
      </div>

      <h3 class="ds3-subtitle">Select / Checkbox / Switch</h3>
      <div class="ds3-row">
        <ASelect v-model:value="selectValue" style="min-width: 180px">
          <ASelectOption value="a">全部类型</ASelectOption>
          <ASelectOption value="b">仅图片</ASelectOption>
          <ASelectOption value="c">仅视频帧</ASelectOption>
        </ASelect>
        <ACheckbox v-model:checked="checked">同时搜索团队空间</ACheckbox>
        <ASwitch v-model:checked="switchOn" />
      </div>

      <h3 class="ds3-subtitle">FilterChip</h3>
      <div class="ds3-row ds3-row--wrap">
        <VsFilterChip
          v-for="(chip, index) in chips"
          :key="chip.label"
          :selected="chip.selected"
          :disabled="chip.disabled"
          :count="chip.count"
          data-testid="chip"
          @toggle="toggleChip(index)"
        >
          {{ chip.label }}
        </VsFilterChip>
      </div>
    </section>

    <!-- ================= 浮层 ================= -->
    <section id="overlays" class="ds3-section" data-shot="overlays">
      <h2 class="ds3-section__title">antd 浮层</h2>
      <p class="ds3-section__lead">逐个打开，检查双主题下的表面、文字、边界与焦点。</p>
      <div class="ds3-row">
        <AButton data-testid="open-modal" @click="modalOpen = true">Modal</AButton>
        <AButton data-testid="open-drawer" @click="drawerOpen = true">Drawer</AButton>
        <ADropdown trigger="click">
          <AButton data-testid="open-dropdown">Dropdown</AButton>
          <template #overlay>
            <AMenu>
              <AMenuItem key="1">重命名</AMenuItem>
              <AMenuItem key="2">移动到空间</AMenuItem>
              <AMenuItem key="3" disabled>删除（无权限）</AMenuItem>
            </AMenu>
          </template>
        </ADropdown>
        <ATooltip title="这是 tooltip，不作为唯一信息载体">
          <AButton data-testid="open-tooltip">Tooltip</AButton>
        </ATooltip>
        <AButton data-testid="open-message" @click="() => message.success('已保存到空间')">
          Message
        </AButton>
        <AButton
          data-testid="open-select"
          @click="() => (selectValue = selectValue === 'a' ? 'b' : 'a')"
        >
          切换 Select 值
        </AButton>
      </div>

      <AModal v-model:open="modalOpen" title="新建空间" data-testid="modal">
        <p>对话框用来说明目的，承载表单或确认语义。</p>
        <AInput placeholder="空间名称" />
        <template #footer>
          <AButton @click="modalOpen = false">取消</AButton>
          <AButton type="primary" @click="modalOpen = false">创建</AButton>
        </template>
      </AModal>

      <ADrawer v-model:open="drawerOpen" title="筛选" placement="right">
        <p>抽屉用于移动端或临时任务；标题说明目的。</p>
        <div class="ds3-row ds3-row--wrap">
          <VsFilterChip :selected="true">风景</VsFilterChip>
          <VsFilterChip>建筑</VsFilterChip>
        </div>
      </ADrawer>
    </section>

    <!-- ================= 状态 ================= -->
    <section id="states" class="ds3-section" data-shot="states">
      <h2 class="ds3-section__title">骨架 / 空态 / 错误态</h2>
      <div class="ds3-grid-3">
        <div class="ds3-panel">
          <p class="ds3-panel__label">Skeleton</p>
          <VsSkeleton width="60%" height="20px" radius="sm" />
          <VsSkeleton :lines="3" height="14px" />
        </div>
        <div class="ds3-panel">
          <p class="ds3-panel__label">Empty</p>
          <VsEmptyState title="还没有收藏" description="在作品页点击收藏后，会出现在这里。">
            <template #actions>
              <AButton size="small">去探索</AButton>
            </template>
          </VsEmptyState>
        </div>
        <div class="ds3-panel">
          <p class="ds3-panel__label">Error</p>
          <VsErrorState
            message="保存失败"
            detail="网络中断，草稿已保留在本地。"
            retryable
            :retrying="retrying"
            @retry="onRetry"
          />
        </div>
      </div>
    </section>

    <!-- ================= 图片卡 ================= -->
    <section id="imagecard" class="ds3-section" data-shot="imagecard">
      <h2 class="ds3-section__title">ImageCard 契约</h2>
      <p class="ds3-section__lead">
        固定宽高比预留尺寸、alt 必填、加载骨架、失败可重试、hover/focus 才出操作。
      </p>
      <div class="ds3-grid-3">
        <VsImageCard :src="demoImage" alt="演示图片：VisionSpace 标志" :aspect-ratio="'4 / 3'">
          <template #actions>
            <AButton size="small">收藏</AButton>
          </template>
        </VsImageCard>
        <VsImageCard :src="brokenImage" alt="演示失败态：不存在的图片" :aspect-ratio="'4 / 3'" />
        <VsImageCard :src="demoImage" alt="演示加载态" :aspect-ratio="'4 / 3'" loading="eager" />
      </div>
    </section>

    <!-- ================= 移动端控件 ================= -->
    <section id="mobile" class="ds3-section" data-shot="mobile">
      <h2 class="ds3-section__title">移动端关键控件（窄屏 &lt; 768px）</h2>
      <p class="ds3-section__lead">
        底部导航属于 VDS-32，不在此实现；这里只验证触摸目标与输入区在窄屏的可用性。
      </p>
      <div class="ds3-mobile-frame">
        <AInput placeholder="搜索作品" />
        <div class="ds3-row ds3-row--wrap">
          <VsFilterChip :selected="true">风景</VsFilterChip>
          <VsFilterChip>建筑</VsFilterChip>
          <VsFilterChip>人物</VsFilterChip>
        </div>
        <AButton type="primary" block>主要操作</AButton>
      </div>
    </section>
  </div>
</template>

<style scoped>
.ds3-page {
  min-height: 100vh;
  padding: var(--vs-space-32) var(--vs-space-24) var(--vs-space-80);
  background-color: var(--vs-canvas);
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
}

.ds3-page__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--vs-space-16);
  max-width: 1080px;
  margin: 0 auto var(--vs-space-32);
  padding-bottom: var(--vs-space-16);
  border-bottom: 1px solid var(--vs-rule);
}

.ds3-page__eyebrow {
  margin: 0 0 var(--vs-space-4);
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.ds3-page__title {
  margin: 0;
  font-size: var(--vs-text-page-title);
  line-height: var(--vs-leading-page-title);
  font-weight: var(--vs-weight-semibold);
}

.ds3-page__note {
  margin: var(--vs-space-8) 0 0;
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
}

.ds3-section {
  max-width: 1080px;
  margin: 0 auto var(--vs-space-48);
  padding: var(--vs-space-24);
  border: 1px solid var(--vs-rule);
  border-radius: var(--vs-radius-lg);
  background-color: var(--vs-surface);
}

.ds3-section__title {
  margin: 0 0 var(--vs-space-16);
  font-size: var(--vs-text-section-title);
  line-height: var(--vs-leading-section-title);
  font-weight: var(--vs-weight-semibold);
}

.ds3-section__lead {
  margin: 0 0 var(--vs-space-16);
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
}

.ds3-subtitle {
  margin: var(--vs-space-24) 0 var(--vs-space-12);
  font-size: var(--vs-text-control);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink-muted);
}

.ds3-row {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
}

.ds3-row--wrap {
  flex-wrap: wrap;
}

.ds3-row--wide > * {
  flex: 1 1 240px;
}

.ds3-swatches {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: var(--vs-space-12);
}

.ds3-swatch {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: var(--vs-text-caption);
}

.ds3-swatch__chip {
  height: 40px;
  border: 1px solid var(--vs-rule);
  border-radius: var(--vs-radius-sm);
}

.ds3-swatch__label {
  color: var(--vs-ink);
}

.ds3-swatch__token {
  color: var(--vs-ink-muted);
  font-family: var(--vs-font-mono);
  font-size: 11px;
}

.ds3-type {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-8);
}

.ds3-type__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--vs-space-16);
  color: var(--vs-ink);
}

.ds3-type__row code {
  flex: none;
  color: var(--vs-ink-muted);
  font-family: var(--vs-font-mono);
  font-size: 11px;
}

.ds3-radii,
.ds3-shadows {
  display: flex;
  flex-wrap: wrap;
  gap: var(--vs-space-16);
}

.ds3-radius {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--vs-ink-muted);
}

.ds3-radius__box {
  width: 56px;
  height: 40px;
  background-color: var(--vs-raised);
  border: 1px solid var(--vs-control-border);
}

.ds3-shadow {
  display: grid;
  place-items: center;
  width: 88px;
  height: 56px;
  border-radius: var(--vs-radius-md);
  background-color: var(--vs-surface);
  border: 1px solid var(--vs-rule);
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

/* 程序化最差底图：高频噪声 + 极端明暗，比真实照片更严苛 */
.ds3-glass-stage {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--vs-space-16);
  padding: var(--vs-space-24);
  border-radius: var(--vs-radius-lg);
  background-color: #111;
  background-image:
    linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.95) 0 12%,
      transparent 12% 24%,
      #000 24% 36%,
      transparent 36%
    ),
    radial-gradient(circle at 20% 20%, #ff3d81 0 18%, transparent 19%),
    radial-gradient(circle at 78% 70%, #3ddc97 0 22%, transparent 23%),
    radial-gradient(circle at 55% 30%, #ffd93d 0 14%, transparent 15%),
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E");
  background-blend-mode: normal, normal, normal, normal, overlay;
}

.ds3-glass-stage--fallback {
  margin-top: var(--vs-space-8);
}

.ds3-glass-card {
  padding: var(--vs-space-16);
  border-radius: var(--vs-radius-lg);
}

.ds3-glass-card__title {
  margin: 0 0 var(--vs-space-4);
  font-size: var(--vs-text-title);
  line-height: var(--vs-leading-title);
  font-weight: var(--vs-weight-semibold);
  color: var(--vs-ink);
}

.ds3-glass-card__body {
  margin: 0;
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  color: var(--vs-ink-muted);
}

.ds3-glass-cell__usage {
  /* 说明文字落在高频底图上：垫一层实体底色，别让说明本身成为对比度反例 */
  display: inline-block;
  margin: var(--vs-space-8) 0 0;
  padding: 2px var(--vs-space-8);
  border-radius: var(--vs-radius-sm);
  background-color: var(--vs-surface);
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
}

.ds3-grid-3 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--vs-space-16);
}

.ds3-panel {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-12);
  padding: var(--vs-space-16);
  border: 1px solid var(--vs-rule);
  border-radius: var(--vs-radius-md);
  background-color: var(--vs-canvas);
}

.ds3-panel__label {
  margin: 0;
  font-size: var(--vs-text-caption);
  color: var(--vs-ink-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.ds3-mobile-frame {
  max-width: 360px;
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-12);
  padding: var(--vs-space-16);
  border: 1px solid var(--vs-rule);
  border-radius: var(--vs-radius-lg);
  background-color: var(--vs-canvas);
}

@media (max-width: 768px) {
  .ds3-page {
    padding: var(--vs-space-16) var(--vs-space-12) var(--vs-space-64);
  }
  .ds3-section {
    padding: var(--vs-space-16);
  }
  .ds3-page__header {
    flex-direction: column;
  }
}
</style>
