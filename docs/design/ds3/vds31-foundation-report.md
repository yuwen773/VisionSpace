# VDS-31 共享 UI 基础设施 · 交付报告

状态：`DRAFT_FOR_VISUAL_REVIEW`（等待产品负责人真实视觉验收；未合并、未部署）
分支：`design/vds31-shared-ui-foundation`，基于 `origin/main@30f6fa8`（PR #203 合并后）
日期：2026-11-29

本文件记录 VDS-31 的实施范围、可复核证据与遗留问题。规则与方向以根 `DESIGN.md` 为唯一来源；
本文只描述落地状态，不新增规范。

---

## 1. 交付了什么

一条链路：**令牌（A）→ 材质（B）→ 组件（C）**，三步在同一分支连续完成，未做全仓审计，
未迁移任何业务页面，未改动业务接口、权限或数据隔离。

| 阶段 | 交付物 | 关键文件 |
|---|---|---|
| A 令牌与主题 | 极光令牌去重（Q10）、`--vs-*` 语义层、自托管 Inter、antd 桥接、JS 侧取色改造 | `styles/design-tokens.css`、`styles/vs-tokens.css`、`styles/vs-fonts.css`、`styles/tokens.css`、`styles/antd-vs-bridge.css`、`composables/diagramRenderers.ts` |
| B 材质 | G0–G3、S0–S3、控件边界、焦点环、动效、`backdrop-filter` 回退、局部实体底板 | `styles/vs-materials.css` |
| C 组件 | GlassSurface / FilterChip / ImageCard / Skeleton / EmptyState / ErrorState | `components/ui/*.vue` |
| 预览 | 仅开发环境的 UI Kit 页面（生产构建已剔除） | `pages/dev/Ds3UiKitPage.vue`、`router/index.ts` |
| 自检 | 令牌与 DESIGN.md 的一致性检查（本地工具） | `frontend/scripts/check-vs-tokens.mjs` |

## 2. A：令牌与主题

### 2.1 Q10 收口：生产与 Harness 只剩一个来源

- 极光主题原语（233 条声明）原本**内联在 `global.css`**，而 `design-tokens.css` 另存了一份
  更旧的副本（159 条，少 71 条、多 4 条无人引用的 `--color-nebula-*`），只有
  `harness-src/main.ts` 引用旧副本。这就是生产与验收 harness 长期跑在两套极光色板上的原因。
- 现在：令牌块移入 `design-tokens.css`（唯一来源），`global.css` 不再持有任何令牌；
  新增 `styles/tokens.css` 作为**唯一加载入口**，生产与 harness 都只 import 它。
- 加载顺序：`vs-fonts → design-tokens(极光) → design-tokens-ziyan(紫漾) → vs-tokens → vs-materials`。

### 2.2 `--vs-*` 语义层

两套主题共用同一份语义契约（角色名相同、值按主题映射）：

| 分组 | 令牌 | 数量 |
|---|---|---|
| 与主题无关（`:root`） | 字体栈、字阶/行高、间距、圆角、控件尺寸、动效、焦点环 | 59 |
| 主题级（每套主题各一份） | 底面 3、文字 5（含新增 `--vs-ink-disabled`）、边界 2、强调 4、焦点 1、状态 4、阴影 4、材质填充 9、光学边缘 6 | 41 |
| 合计 | | 100 |

数值可追溯到 `DESIGN.md` 的 YAML：`npm run check:vs-tokens` 会逐条比对
`colors.light` / `colors.dark` 的 18 个角色与 `--vs-*` 的十六进制值，并检查两套主题的
令牌集合完全一致、源码没有悬空引用。当前结果：

```
✓ DS3 令牌自检通过
  定义： root 59 / theme-pop 41 / theme-aurora 41，源码引用 79
  DESIGN.md 角色覆盖：light 18 / dark 18
```

`--vs-ink-disabled` 是 Gate A 裁决新增的禁用态语义令牌：浅色 `#8B8EA3`、深色 `#6B7189`。
禁用态豁免 4.5:1，但按规则不得成为仍需阅读的唯一信息载体。

### 2.3 字体

- **Inter 自托管**：`assets/font/inter/inter-latin.woff2`（48 KB）与 `inter-latin-ext.woff2`
  （85 KB），SIL OFL 1.1（同目录 `OFL.txt`）。Google 对该家族返回可变字体，400/500/600
  三个请求字节完全相同，因此每个子集只存一份，用 `font-weight: 100 900` 声明可变轴。
- **运行时远端只剩两类**：中文 Noto Sans SC、等宽 JetBrains Mono（`index.html` 单条 `<link>`）。
  实测外部请求中已经没有任何 Inter / Fredoka / Nunito / Noto Serif SC 的请求。
- 移除了三处 `KaushanScript` `@font-face` 与 89 KB 的 OTF 资产（Gate A 允许的渐进移除）；
  `--font-brand` 作为兼容名指向同一个无衬线栈。
- 移除了两处会**二次发起字体请求**的 `@import`（`award-page.css`、`PictureDetailPage.vue`）。
  后者此前在生产 CSS 里留下两份 `Noto Serif SC` 的 ttf 外链。
- 5 个页面级衬线变量（`--ex-serif` / `--lp-serif` / `--uc-serif` / `--admin-serif` / `--aw-serif`）
  与 2 处硬编码 `Noto Serif SC` 统一指向 `var(--vs-font-sans)`：DS3 不再加载衬线字体，
  留着旧字族只会回退到系统宋体。这是**可见的字形变化**，见 [兼容问题清单](vds31-compat.md)。

### 2.4 Ant Design

实测结论（这是本节最重要的发现）：**旧的 39 条 `--ant-*` 变量没有任何消费者**——
项目没有使用 `ConfigProvider`，也没有开启 cssinjs 的 `cssVar`，ant-design-vue 4 的运行时样式
根本不读这些变量。它们是死代码，已删除。

真正生效的桥接是 `styles/antd-vs-bridge.css`，取值全部来自 `--vs-*`：

| 实测项 | 紫漾（light） | 极光（dark） |
|---|---|---|
| 主按钮底色 / 文字 | `#6D28D9` / `#FFFFFF` | `#C4B5FD` / `#1D103D` |
| 主按钮几何 | 高 40px、圆角 12px、14px/500 | 同左 |
| 次按钮 | `#EFEDF8` 底、`#DAD9E7` 边 | `#242840` 底、`#363B55` 边 |
| 输入/下拉边界 | `#85869B`（1px） | `#747C9A`（1px） |
| 开关 / 复选框选中 | `#6D28D9` | `#C4B5FD` |
| 危险语义 | `#B91C1C` | `#FCA5A5` |
| Drawer 表面 / 文字 | `#FFFFFF` / `#17182A` | `#171B2D` / `#F5F5FC` |
| 焦点轮廓 | 2px 实心 `#6D28D9` | 2px 实心 `#C4B5FD` |

**没有引入 ConfigProvider**：实测需要对齐的是浮层与表单的表面、文字、边界与焦点，
组件级覆盖即可达成，且不改变 antd 的尺寸、动画、虚拟滚动与无障碍语义。等 VDS-33..36
页面迁移确实需要全量换装时，再按届时测量结论决定是否引入。

## 3. B：材质

`vs-materials.css` 提供 `.vs-glass` + `.vs-glass-g0..g3`、`.vs-shadow-0..3`、`.vs-control-border`、
`.vs-focus-ring`、`.vs-interactive`、`.vs-solid-plate`、`.vs-visually-hidden`。

- G0–G3 的 alpha / blur / saturate 与 `materials.md` 完全一致（浅 .84/.90/.60，深 .88/.92/.65）。
- alpha 只作用于背景填充，组件内没有任何 `opacity` 淡化文字。
- G3 默认**不承载文字**：样式里不设文字颜色与字号；需要文字时必须用 `plate`
  （局部实体底板）并先按真实底图复测。预览页第二块即为此用法的示范。
- `@supports not (backdrop-filter…)` 时自动回退实体表面，并关掉 G3 的浮雕边缘。
- `prefers-reduced-motion` 下关闭骨架脉冲、G3 顶部高光与按压位移。

### 实测对比度（最差底图）

底图是程序化生成的高频高对比图案（渐变条 + 三色圆 + 噪声），比真实照片更严苛。
做法：截取卡片内无文字区域，取平均色，与其上文字的令牌色按 sRGB 计算 WCAG 比值。

| 材质 | 紫漾：标题 / 正文 14px | 极光：标题 / 正文 14px |
|---|---|---|
| G0 实体 | 17.49 / 6.81 | 15.72 / 9.74 |
| G1 轻玻璃 | 12.50 / **4.87** | 15.77 / 9.77 |
| G2 毛玻璃 | 16.38 / 6.38 | 13.52 / 8.37 |
| G3 + 局部实体底板 | 14.92 / 5.81 | 12.23 / 7.58 |
| G3 强制实体回退 | 17.49 / 6.81 | 15.72 / 9.74 |

结论：G1/G2 在**这块最差底图**上仍满足 4.5:1，但紫漾 G1 的 4.87 余量不大。
真实页面若遇到更亮的底图，应按规则提升不透明度或回退 G0——这条余量写进使用指南。
G3 在无底板承载文字的情形**未做也不允许**（VDS-30 实测浅色复杂底图为 2.95:1）。

## 4. C：组件

| 组件 | 处理方式 | 理由 |
|---|---|---|
| Button / IconButton | antd + 令牌桥接 | 不为 antd 加无意义包装；图标按钮用 `a-button` 的图标形式 + `aria-label` |
| Input / Search | antd + 令牌桥接 | 同上 |
| Select / Dropdown / Menu / Popover / Tooltip / Message | antd + 令牌桥接 | 实测浮层表面与文字在双主题下正确 |
| Dialog / Drawer | antd + 令牌桥接 | 同上 |
| `VsGlassSurface` | 新增 | 无既有实现；G0–G3 的材质契约需要统一入口 |
| `VsFilterChip` | 新增 | 无既有实现；选中态需同时用 `aria-pressed` + 对勾，不只靠颜色 |
| `VsImageCard` | 新增 | 页面内联实现无法复用；固定比例、alt 必填、失败重试是验收硬要求 |
| `VsSkeleton` / `VsEmptyState` / `VsErrorState` | 新增 | 无既有实现；空态/错误态的文案结构需要固定 |

状态覆盖：default / hover / pressed / focus-visible / selected / disabled / loading / error
在预览页与桥接层分别可见；键盘焦点为 2px 实心外轮廓（实测 `outline: solid 2px`）。

## 5. 本地预览

```bash
cd frontend && npm install
npm run dev            # 打开 http://localhost:5173/dev/ui-kit
```

- 该路由只在 `import.meta.env.DEV` 下注册，生产构建里连页面模块一起被消除
  （已验证 `dist/` 中不存在该页面）。
- 页面右上角按钮切换双主题；主题仍走既有的 `class + data-theme + localStorage('ycloud-theme')`。
- 截图脚本使用系统 Chrome（本机无 Playwright 浏览器下载），关键截图存放在
  `docs/design/ds3/evidence/vds31/`。

## 6. 验证结果

| 项 | 结果 |
|---|---|
| `npm run type-check` | 通过 |
| `npm run build` | 通过；`dist/` 内无 `/dev/ui-kit` 页面；Inter woff2 已随包发布 |
| `npx vitest run` | 39 文件 / 275 用例全部通过 |
| `npx eslint`（改动文件） | 通过 |
| `npm run check:vs-tokens` | 通过（见 §2.2） |
| 双主题实测 | `html` 同时具备 `theme-*` 类与 `data-theme`，`localStorage` 正确 |
| 字体实测 | `document.fonts.check('400/600 16px Inter')` 均为真；`body` 计算字体栈为 Inter 优先 |
| 外链请求 | 仅 Noto Sans SC 子集与 JetBrains Mono；无 Inter / 旧字族请求 |
| 浮层实测 | Modal / Drawer / Dropdown / Select 双主题表面、文字、边界均为 `--vs-*` 取值 |
| 焦点实测 | `outline-style: solid`、`outline-width: 2px` |

## 7. 未做与边界

- 未实现全局导航、移动端底部导航（归 VDS-32）。
- 未迁移任何业务页面的结构与信息架构（归 VDS-33..36）。
- 未重建 Design Playground，未新增常驻 CI 门禁（`check:vs-tokens` 是本地脚本，未接 CI）。
- 未修改业务接口、权限、数据隔离；未替换未定稿的 Logo。
- 未删除任何仍被页面使用的背景组件（`EditorialAtmosphere`、`GrainientBackground`、`DomeGallery` 原样保留）。

## 8. 结论

**Go**：A → B → C 的共享基础设施可运行、可验证，验收项均有可复核证据。
遗留问题见 [兼容问题清单](vds31-compat.md)——其中"衬线字体改为无衬线"与"antd 按钮由渐变改为实体色"
是**有意的可见变化**，需要在真实视觉验收里确认，其余均为不影响现状的过渡项。

按要求：不自动合并、不部署、不进入 VDS-32，等待产品负责人真实验收。
