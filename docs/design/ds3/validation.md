# 验证报告 · 2026-11-29

状态：本地候选实验通过基础检查，生产 UI 未验证。

- YAML 解析通过；80 个引用出现位置全部可解析；本地文档链接检查通过（生成本报告后再核查）。
- 23 张原始概念图已归档。
- 对实体色板执行 WCAG sRGB 对比度计算，共 68 组，68 组达到设定阈值。玻璃与真实复杂底图的对比度没有自动证明，仍待进一步验证。
- Chromium 本地实验（容器禁用 file://，将同一 CSS 内容内联后测试，未验证本地文件协议加载）：1440、768、390、320 × 两主题共 8 个场景，未发现水平溢出；主题切换、复杂底图开关、实体回退、G2 16px 模糊与示例输入均通过；无页面 JS 异常。
- 仅验证独立 lab，不代表真实 Vue 页面、真实设备、键盘读屏、性能或完整响应式已通过。
- 官方 CLI 未执行，不能宣称官方 lint 通过；待项目环境使用已安装或固定版本验证。
- Logo 尚未矢量化、查重或确认小尺寸；真实功能及仓库映射未复核；无生产代码修改。

[浅色实验截图](lab-light.png) · [深色实验截图](lab-dark.png)

## 实体颜色检查

| 主题 | 背景 | 前景 | 比值 | 阈值 | 结果 |
|---|---|---|---:|---:|---|
| light | canvas | ink | 16.38:1 | 4.5:1 | PASS |
| light | canvas | muted | 6.38:1 | 4.5:1 | PASS |
| light | canvas | placeholder | 5.08:1 | 4.5:1 | PASS |
| light | canvas | accent | 6.65:1 | 4.5:1 | PASS |
| light | canvas | success | 5.14:1 | 4.5:1 | PASS |
| light | canvas | warning | 6.64:1 | 4.5:1 | PASS |
| light | canvas | danger | 6.06:1 | 4.5:1 | PASS |
| light | canvas | info | 6.28:1 | 4.5:1 | PASS |
| light | surface | ink | 17.49:1 | 4.5:1 | PASS |
| light | surface | muted | 6.81:1 | 4.5:1 | PASS |
| light | surface | placeholder | 5.42:1 | 4.5:1 | PASS |
| light | surface | accent | 7.10:1 | 4.5:1 | PASS |
| light | surface | success | 5.48:1 | 4.5:1 | PASS |
| light | surface | warning | 7.09:1 | 4.5:1 | PASS |
| light | surface | danger | 6.47:1 | 4.5:1 | PASS |
| light | surface | info | 6.70:1 | 4.5:1 | PASS |
| light | raised | ink | 15.11:1 | 4.5:1 | PASS |
| light | raised | muted | 5.88:1 | 4.5:1 | PASS |
| light | raised | placeholder | 4.68:1 | 4.5:1 | PASS |
| light | raised | accent | 6.14:1 | 4.5:1 | PASS |
| light | raised | success | 4.74:1 | 4.5:1 | PASS |
| light | raised | warning | 6.12:1 | 4.5:1 | PASS |
| light | raised | danger | 5.59:1 | 4.5:1 | PASS |
| light | raised | info | 5.79:1 | 4.5:1 | PASS |
| light | canvas | control-border | 3.34:1 | 3:1 | PASS |
| light | canvas | focus | 6.65:1 | 3:1 | PASS |
| light | surface | control-border | 3.57:1 | 3:1 | PASS |
| light | surface | focus | 7.10:1 | 3:1 | PASS |
| light | raised | control-border | 3.08:1 | 3:1 | PASS |
| light | raised | focus | 6.14:1 | 3:1 | PASS |
| light | accent | on-accent | 7.10:1 | 4.5:1 | PASS |
| light | accent-hover | on-accent | 8.98:1 | 4.5:1 | PASS |
| light | accent-pressed | on-accent | 10.95:1 | 4.5:1 | PASS |
| light | accent-soft | accent | 5.84:1 | 4.5:1 | PASS |
| dark | canvas | ink | 17.40:1 | 4.5:1 | PASS |
| dark | canvas | muted | 10.78:1 | 4.5:1 | PASS |
| dark | canvas | placeholder | 8.55:1 | 4.5:1 | PASS |
| dark | canvas | accent | 10.23:1 | 4.5:1 | PASS |
| dark | canvas | success | 12.39:1 | 4.5:1 | PASS |
| dark | canvas | warning | 13.10:1 | 4.5:1 | PASS |
| dark | canvas | danger | 9.95:1 | 4.5:1 | PASS |
| dark | canvas | info | 10.47:1 | 4.5:1 | PASS |
| dark | surface | ink | 15.72:1 | 4.5:1 | PASS |
| dark | surface | muted | 9.74:1 | 4.5:1 | PASS |
| dark | surface | placeholder | 7.73:1 | 4.5:1 | PASS |
| dark | surface | accent | 9.24:1 | 4.5:1 | PASS |
| dark | surface | success | 11.19:1 | 4.5:1 | PASS |
| dark | surface | warning | 11.83:1 | 4.5:1 | PASS |
| dark | surface | danger | 8.99:1 | 4.5:1 | PASS |
| dark | surface | info | 9.46:1 | 4.5:1 | PASS |
| dark | raised | ink | 13.32:1 | 4.5:1 | PASS |
| dark | raised | muted | 8.25:1 | 4.5:1 | PASS |
| dark | raised | placeholder | 6.55:1 | 4.5:1 | PASS |
| dark | raised | accent | 7.83:1 | 4.5:1 | PASS |
| dark | raised | success | 9.48:1 | 4.5:1 | PASS |
| dark | raised | warning | 10.03:1 | 4.5:1 | PASS |
| dark | raised | danger | 7.62:1 | 4.5:1 | PASS |
| dark | raised | info | 8.02:1 | 4.5:1 | PASS |
| dark | canvas | control-border | 4.58:1 | 3:1 | PASS |
| dark | canvas | focus | 10.23:1 | 3:1 | PASS |
| dark | surface | control-border | 4.14:1 | 3:1 | PASS |
| dark | surface | focus | 9.24:1 | 3:1 | PASS |
| dark | raised | control-border | 3.51:1 | 3:1 | PASS |
| dark | raised | focus | 7.83:1 | 3:1 | PASS |
| dark | accent | on-accent | 9.53:1 | 4.5:1 | PASS |
| dark | accent-hover | on-accent | 12.67:1 | 4.5:1 | PASS |
| dark | accent-pressed | on-accent | 6.46:1 | 4.5:1 | PASS |
| dark | accent-soft | accent | 7.32:1 | 4.5:1 | PASS |
