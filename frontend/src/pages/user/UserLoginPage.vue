<template>
  <AuthShell active="login">
    <form class="auth-form" novalidate @submit.prevent="handleSubmit">
      <AuthTextField
        id="login-account"
        v-model="formState.userAccount"
        label="账号"
        placeholder="请输入账号"
        autocomplete="username"
        :icon="User"
        :error="errors.userAccount"
        :disabled="submitting"
        @input="clearError('userAccount')"
      />

      <AuthTextField
        id="login-password"
        v-model="formState.userPassword"
        label="密码"
        type="password"
        placeholder="请输入密码"
        autocomplete="current-password"
        :icon="Lock"
        :error="errors.userPassword"
        :disabled="submitting"
        @input="clearError('userPassword')"
      />

      <p v-if="formError" class="auth-form__error" role="alert">{{ formError }}</p>

      <AuthSubmitButton :loading="submitting" label="登录" loading-label="登录中" />
    </form>
  </AuthShell>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { Lock, User } from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/userLogin.ts'
import { userLoginUsingPost } from '@/api/userController.ts'
import { message } from 'ant-design-vue'
import router from '@/router'
import AuthShell from '@/components/auth/AuthShell.vue'
import AuthTextField from '@/components/auth/AuthTextField.vue'
import AuthSubmitButton from '@/components/auth/AuthSubmitButton.vue'

// 请求契约里的字段是可选的；表单状态按必填持有，提交时再交给接口类型
const formState = reactive<{ userAccount: string; userPassword: string }>({
  userAccount: '',
  userPassword: '',
})

type FieldName = 'userAccount' | 'userPassword'
const errors = reactive<Partial<Record<FieldName, string>>>({})
const formError = ref('')

const loginUserStore = useLoginUserStore()
const submitting = ref(false)

const clearError = (field: FieldName) => {
  if (errors[field]) errors[field] = undefined
  if (formError.value) formError.value = ''
}

/** 校验规则与后端一致：账号至少 4 位、密码至少 8 位；失败时把焦点交给第一个出错的字段 */
const validate = () => {
  const account = formState.userAccount.trim()
  errors.userAccount = !account ? '请输入账号' : account.length < 4 ? '账号至少 4 位' : undefined
  errors.userPassword = !formState.userPassword
    ? '请输入密码'
    : formState.userPassword.length < 8
      ? '密码不能小于 8 位'
      : undefined

  const firstInvalid: FieldName | undefined = errors.userAccount
    ? 'userAccount'
    : errors.userPassword
      ? 'userPassword'
      : undefined
  if (firstInvalid) {
    document
      .getElementById(firstInvalid === 'userAccount' ? 'login-account' : 'login-password')
      ?.focus()
    return false
  }
  return true
}

const handleSubmit = async () => {
  if (submitting.value) return
  formError.value = ''
  if (!validate()) return

  submitting.value = true
  try {
    const res = await userLoginUsingPost({
      userAccount: formState.userAccount.trim(),
      userPassword: formState.userPassword,
    })
    if (res.data.code === 0 && res.data.data) {
      await loginUserStore.fetchUserLogin()
      // 确保用户信息获取成功
      if (!loginUserStore.loginUser.id) {
        formError.value = '获取用户信息失败，请重新登录'
        return
      }
      message.success('登录成功，欢迎回来')
      // 登录成功后跳转回原页面（防止开放重定向攻击）
      const redirect = router.currentRoute.value.query.redirect as string
      if (redirect && !redirect.startsWith('http://') && !redirect.startsWith('https://')) {
        await router.push({ path: redirect, replace: true })
      } else if (loginUserStore.loginUser.userRole === 'admin') {
        await router.push({ path: '/admin/dashboard', replace: true })
      } else {
        await router.push({ path: '/', replace: true })
      }
    } else {
      formError.value = res.data.message || '登录失败，请检查账号或密码'
    }
  } catch {
    formError.value = '登录失败，请稍后重试'
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.auth-form {
  display: flex;
  flex-direction: column;
  gap: var(--vs-space-16);
}

.auth-form__error {
  margin: 0;
  padding: var(--vs-space-12);
  border: 1px solid color-mix(in srgb, var(--vs-danger) 40%, transparent);
  border-radius: var(--vs-radius-md);
  background: color-mix(in srgb, var(--vs-danger) 10%, transparent);
  color: var(--vs-danger);
  font-size: var(--vs-text-caption);
  line-height: var(--vs-leading-caption);
}
</style>
