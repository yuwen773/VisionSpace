<template>
  <div class="uc-tags" :class="{ 'is-focus': focused }">
    <ul v-if="model.length" class="uc-tags__list">
      <li v-for="(tag, index) in model" :key="`${tag}-${index}`" class="uc-chip uc-tags__chip">
        <span>{{ tag }}</span>
        <button
          type="button"
          class="uc-tags__remove vs-focus-ring"
          :aria-label="`移除 ${tag}`"
          @click="remove(index)"
        >
          <X :size="12" aria-hidden="true" />
        </button>
      </li>
    </ul>
    <input
      :id
      v-model="draft"
      class="uc-tags__input"
      type="text"
      :placeholder="model.length ? '' : placeholder"
      :maxlength="maxlength"
      autocomplete="off"
      @focus="focused = true"
      @blur="onBlur"
      @keydown.enter.prevent="commit"
      @keydown="onKeydown"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { X } from 'lucide-vue-next'

/**
 * 标签输入：回车、逗号或失焦把草稿收成标签；空输入时退格删掉最后一个。
 * 原生 input + 令牌，不依赖组件库的多选皮肤，两种主题下边界一致。
 */
withDefaults(
  defineProps<{
    id: string
    placeholder?: string
    maxlength?: number
  }>(),
  { placeholder: '', maxlength: 20 },
)

const model = defineModel<string[]>({ required: true })

const draft = ref('')
const focused = ref(false)

const commit = () => {
  const value = draft.value.trim()
  if (!value) return
  if (!model.value.includes(value)) {
    model.value = [...model.value, value]
  }
  draft.value = ''
}

const onBlur = () => {
  focused.value = false
  commit()
}

const remove = (index: number) => {
  model.value = model.value.filter((_, i) => i !== index)
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === ',') {
    event.preventDefault()
    commit()
    return
  }
  if (event.key === 'Backspace' && !draft.value && model.value.length) {
    remove(model.value.length - 1)
  }
}
</script>

<style scoped>
.uc-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--vs-space-8);
  min-height: var(--vs-control-height-input);
  padding: 6px var(--vs-space-12);
  border: 1px solid var(--vs-input-border);
  border-radius: var(--vs-radius-md);
  background: var(--vs-input-bg);
  box-shadow: var(--vs-input-shadow);
  transition:
    border-color var(--vs-duration-focus) var(--vs-ease-out),
    background-color var(--vs-duration-focus) var(--vs-ease-out),
    box-shadow var(--vs-duration-focus) var(--vs-ease-out);
}

.uc-tags.is-focus {
  border-color: color-mix(in oklab, var(--vs-accent) 60%, transparent);
  background: var(--vs-surface);
  box-shadow:
    var(--vs-input-shadow),
    0 0 0 3px var(--vs-focus-halo);
}

.uc-tags__list {
  display: contents;
  margin: 0;
  padding: 0;
  list-style: none;
}

.uc-tags__chip {
  padding-right: 4px;
}

.uc-tags__remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: var(--vs-radius-pill);
  background: transparent;
  color: var(--vs-ink-muted);
  cursor: pointer;
}

.uc-tags__remove:hover {
  background-color: var(--vs-surface);
  color: var(--vs-ink);
}

.uc-tags__input {
  flex: 1;
  min-width: 120px;
  height: 28px;
  border: 0;
  background: transparent;
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-body);
  line-height: var(--vs-leading-body);
  outline: none;
}

.uc-tags__input::placeholder {
  color: var(--vs-ink-placeholder);
}

@media (max-width: 767px) {
  .uc-tags__remove {
    width: 28px;
    height: 28px;
  }

  /* 触屏上输入框本身要够 44px 高：外壳加高，输入框拉伸 */
  .uc-tags {
    min-height: calc(var(--vs-touch-target) + 12px);
  }

  .uc-tags__input {
    align-self: stretch;
    min-height: var(--vs-touch-target);
  }
}

/* 触屏上把移除按钮的命中区撑到 44px，不改变标签本身的尺寸 */
@media (hover: none), (max-width: 767px) {
  .uc-tags__remove {
    position: relative;
  }

  .uc-tags__remove::after {
    content: '';
    position: absolute;
    inset: -8px;
  }
}
</style>
