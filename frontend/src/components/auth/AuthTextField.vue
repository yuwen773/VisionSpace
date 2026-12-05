<template>
  <div class="auth-field">
    <label class="auth-field__label" :for="id">{{ label }}</label>
    <div class="auth-field__box" :class="{ 'is-invalid': Boolean(error), 'is-disabled': disabled }">
      <component :is="icon" v-if="icon" class="auth-field__icon" :size="18" aria-hidden="true" />
      <input
        :id="id"
        v-model="model"
        class="auth-field__input"
        :type="inputType"
        :placeholder="placeholder"
        :autocomplete="autocomplete"
        :disabled="disabled"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="error ? `${id}-error` : undefined"
        @input="emit('input')"
      />
      <button
        v-if="type === 'password'"
        type="button"
        class="field-toggle"
        :aria-label="`${revealed ? '隐藏' : '显示'}${revealLabel ?? label}`"
        :aria-pressed="revealed"
        @click="revealed = !revealed"
      >
        <EyeOff v-if="revealed" :size="17" aria-hidden="true" />
        <Eye v-else :size="17" aria-hidden="true" />
      </button>
    </div>
    <p v-if="error" :id="`${id}-error`" class="auth-field__error">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, type Component } from 'vue'
import { Eye, EyeOff } from 'lucide-vue-next'

/**
 * 认证表单的一行输入：标签与控件用同一个 id 关联，密码字段自带可见性切换。
 * 原生 input + DS3 令牌，不依赖组件库的输入框皮肤，两种主题下边界一致。
 */
const props = withDefaults(
  defineProps<{
    id: string
    label: string
    type?: 'text' | 'password'
    placeholder?: string
    autocomplete?: string
    /** 无障碍文案里的对象名，省略时用 label */
    revealLabel?: string
    /** 字段级错误：为空表示通过 */
    error?: string
    disabled?: boolean
    /**
     * 前缀图标。不给默认值：lucide 图标是函数式组件，
     * 直接当 prop 默认值会被 Vue 当成工厂函数调用。
     */
    icon?: Component
  }>(),
  { type: 'text', disabled: false },
)

// 可选的表单字段（如确认密码）也要能直接绑定
const model = defineModel<string>()

const emit = defineEmits<{ (e: 'input'): void }>()

const revealed = ref(false)
const inputType = computed(() =>
  props.type === 'password' && revealed.value ? 'text' : props.type,
)
</script>

<style scoped>
.auth-field {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-8);
}

.auth-field__label {
  color: var(--vs-ink-muted);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
  font-weight: var(--vs-weight-medium);
}

.auth-field__box {
  display: flex;
  align-items: center;
  gap: var(--vs-space-12);
  height: 52px;
  padding: 0 var(--vs-space-20);
  border: 1px solid var(--vs-input-border);
  border-radius: var(--vs-radius-pill);
  background: var(--vs-input-bg);
  box-shadow: var(--vs-input-shadow);
  transition:
    background-color var(--vs-duration-hover) var(--vs-ease-out),
    border-color var(--vs-duration-focus) var(--vs-ease-out),
    box-shadow var(--vs-duration-focus) var(--vs-ease-out);
}

.auth-field__box:hover:not(.is-disabled):not(.is-invalid) {
  border-color: color-mix(in oklab, var(--vs-accent) 36%, transparent);
  background: var(--vs-surface);
}

.auth-field__box:focus-within {
  border-color: var(--vs-accent);
  background: var(--vs-surface);
  box-shadow: 0 0 0 3px var(--vs-focus-halo);
}

.auth-field__box.is-invalid {
  border-color: var(--vs-danger);
}

.auth-field__box.is-invalid:focus-within {
  box-shadow: 0 0 0 3px color-mix(in oklab, var(--vs-danger) 20%, transparent);
}

.auth-field__box.is-disabled {
  background: var(--vs-raised);
  box-shadow: none;
}

.auth-field__icon {
  flex: none;
  color: var(--vs-ink-muted);
}

.auth-field__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--vs-ink);
  font-family: var(--vs-font-sans);
  font-size: var(--vs-text-body-large);
  line-height: var(--vs-leading-body-large);
  outline: none;
}

.auth-field__input::placeholder {
  color: var(--vs-ink-placeholder);
}

/* 自绘的密码可见性切换：键盘可达，焦点环与其它控件一致 */
.field-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex: none;
  margin-right: calc(var(--vs-space-8) * -1);
  padding: 0;
  border: 0;
  border-radius: var(--vs-radius-sm);
  background: transparent;
  color: var(--vs-ink-muted);
  cursor: pointer;
  transition: color var(--vs-duration-hover) var(--vs-ease-out);
}

.field-toggle:hover {
  color: var(--vs-ink);
}

.field-toggle:focus-visible {
  outline: 2px solid var(--vs-accent);
  outline-offset: 2px;
}

.auth-field__error {
  margin: 0;
  color: var(--vs-danger);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}

@media (prefers-contrast: more) {
  .auth-field__box {
    border-color: var(--vs-control-border);
  }
}

@media (forced-colors: active) {
  .auth-field__box {
    border: 1px solid CanvasText;
    box-shadow: none;
  }
}

@media (max-width: 767px) {
  .auth-field__box {
    height: 48px;
  }

  .field-toggle {
    width: 44px;
    height: 44px;
    margin-right: calc(var(--vs-space-12) * -1);
  }
}
</style>
