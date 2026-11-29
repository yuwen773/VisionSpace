/**
 * vue-cropper 1.1.4 的 typings 入口（lib/typings/index.d.ts）反向 import 了
 * 未随包发布的 lib/vue-cropper.vue 类型，导致 vue-tsc 报 TS7016。
 * 声明 ImageCropper 使用的组件入口。
 */
declare module 'vue-cropper' {
  import type { DefineComponent } from 'vue'

  export const VueCropper: DefineComponent
}
