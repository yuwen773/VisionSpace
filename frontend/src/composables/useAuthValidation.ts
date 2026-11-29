import { nextTick, reactive } from 'vue'

export function useAuthValidation(formId: string) {
  const errors = reactive<Record<string, string | undefined>>({})

  function updateFieldError(
    name: string | (string | number)[],
    valid: boolean,
    messages: string[] | null,
  ) {
    errors[Array.isArray(name) ? name.join('.') : name] = valid ? undefined : messages?.[0]
  }

  async function focusFirstError() {
    await nextTick()
    document
      .getElementById(formId)
      ?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')
      ?.focus()
  }

  return { errors, updateFieldError, focusFirstError }
}
