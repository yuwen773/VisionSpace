# VDS-30 验证报告 · Design Baseline Verification

日期：2026-11-29 · 范围：候选视觉契约（Design System 3.0 · Luminous Minimalism / 光感极简主义）的可实施性验证。
性质：轻量验证（Gate A）。**未修改任何正式业务页面、接口、CI 或权限逻辑。**

---

## 1. 当前仓库基线

| 项 | 事实 |
|---|---|
| 仓库 | `yuwen773/VisionSpace`，基线 `origin/main` = `a6ac811`（PR #191 后） |
| 后端 | Spring Boot 3.5.16 / Java 21 / MyBatis Plus / PostgreSQL 18 + Redis 7（本轮未触及） |
| 前端 | Vue 3.5 + Vite 6 + Ant Design Vue 4.2.6 + Pinia + ECharts 6；图标 `lucide-vue-next` |
| 主题 | `useTheme.ts`：`aurora`（极光/暗）+ `pop`（紫漾/浅）；`<html>` 的 class **与** `data-theme` 属性**同时**切换（class L63-64，属性 L75/L104）；localStorage `ycloud-theme`，无用户选择时跟随 `prefers-color-scheme` |
| Token | 极光生产令牌**内联在 `styles/global.css` 第 22–349 行的 `.theme-aurora` 块（222 个唯一变量）**；紫漾生产令牌是 `styles/design-tokens-ziyan.css`（`.theme-pop`，197 个变量，经 `global-ziyan.css:6` 的 `@import` 引入）。另有 `global*.css`、`antd-theme*.css`（`--ant-*` 22/17 个）、`admin-theme.css`、`code-theme.css`、`signature.css`、`award-page.css`。**注意 `design-tokens.css` 不是极光令牌源**——它只被 `frontend/harness-src/main.ts`（图表渲染隔离验收入口）引入，且与生产副本已漂移（见 §7-Q10） |
| Ant Design | **无 `ConfigProvider` token 配置**（`main.ts` 仅 `import Antd, { message }` + `reset.css`），主题靠 `--ant-*` CSS 变量覆盖 |
| 字体 | `index.html` 用**一条** css2 请求拉 `Fredoka` / `Nunito` / `JetBrains Mono` / `Noto Serif SC` / `Noto Sans SC`；另有一个**自托管**品牌字体 `KaushanScript`（`src/assets/font/KaushanScript-Regular.otf`，87KB，SIL OFL），三条 `@font-face` 在构建产物里重复指向同一资产。生产构建实测：五个网络字族**都在真实发请求**；`Noto Serif SC` 因 `award-page.css:7` 的 `@import` 被**请求两次**；`var(--font-display)`（Fredoka）有 **51 个消费点**，分布在 25 个文件 → 字体替换是 51 点重构，不是改一条链接 |
| 组件 | `frontend/src/components/` 共 53 个 `.vue`；页面 19 个（`pages/*.vue`） |
| 硬编码颜色 | 76 个 `.vue` 中 **50 个**含 hex/rgba 字面量 —— 迁移面量的主要指标。逐项甄别后，真正不可 token 化的极少：**没有** ECharts 字面量色数组（图表颜色走 `readThemeColors()` 读 CSS 变量）、内联 SVG 的 `fill`/`stroke` 字面量仅 3 处、`canvas` 绘制仅 `GlobalHeader.vue` 一处。其余多为可机械替换的主题表面样式 |
| 现状规范 | `origin/main` 的 `DESIGN.md` = 旧《The Living Visual Archive》档案馆规范（衬线、档案编号、英文眉标）。交付包明确禁止它与新规范并行生效 |
| Git 卫生 | `docs/*` 被 `.gitignore` 忽略；`docs/design/` 整个目录**从未被 Git 跟踪** → 旧规范引用的 `docs/design/surfaces/*`、`token-map.md`、`components.md`、`agent-guide.md` 在干净 checkout 中全部断链 |
| 既有实验设施 | 两处，均**未入库**：① `frontend/playground/`（VDS-02 独立实验场，`:5174`，用于比较旧规范的 A·B·C 三个方向，证据在 `docs/design/playground/evidence/`）；② 交付包自带的 `docs/design/ds3/lab.html`（DS3 材质/控件实验）。本轮**未重建、未改动**任一处，验证只跑 ② |

## 2. DESIGN.md Lint 结果

工具：官方 Google DESIGN.md CLI `@google/design.md@0.4.0`（本轮现场安装到临时目录，不写入仓库依赖）。

```
node node_modules/@google/design.md/dist/index.js lint <DESIGN.md>
```

| 文件 | errors | warnings | infos | 说明 |
|---|---|---|---|---|
| 交付包 `DESIGN.md`（DS3 候选） | **0** | **24** | 1 | 24 条全部是 `orphaned-tokens`：`colors.light/dark` 下的 `canvas`/`muted`/`placeholder`/`rule`/`control-border`/`accent-hover`/`accent-pressed`/`focus`/`success`/`warning`/`danger`/`info` 未被 `components:` 段引用 |
| 仓库现行 `DESIGN.md`（旧档案馆 2.0） | 0 | 5 | 1 | 4 条 `rule`/`rule-strong` 孤儿 + 1 条 `motion` 非受支持键（与 `AGENTS.md` 记录的基线一致） |

结论：

- **结构层面无错误**，YAML 与引用格式合法；`export --format css-vars` 可正常导出（注意：官方导出只产出颜色/间距/圆角，**不产出 typography 与 components**，交付包的 `tokens.css` 是手写派生件，与官方导出不完全等价——这不是错误，但派生流程需要写进 VDS-31）。
- 24 条孤儿告警**不是缺陷**：新规范把语义色板与组件几何拆开管理，组件段只引用了 `accent`/`on-accent`/`raised`/`surface`/`ink`。但它意味着“组件 ↔ Token”覆盖关系在规范里不可机器验证，VDS-31 应补一份可校验的引用表。
- 另注意：交付包 `tokens.css` 把手写 `--vs-type-*` 与 `--glass-rgb`/`--shadow-rgb` 一起放进 `:root`，与官方导出口径不同，落地时以根 YAML 为准重新派生。

文档链接检查：交付包内 `DESIGN.md → materials/surfaces/references/visual-acceptance` 与 `references.md → references/**.png` 共 23 张图，入库路径已重写为 `docs/design/ds3/**`（见 §7 决策 3），干净 checkout 中全部可解析。

## 3. 新旧 Token 映射

完整映射见 **[token-map.md](token-map.md)**（逐 token 的 KEEP/ADAPT/REPLACE/DEPRECATE）。摘要：

| 领域 | 判定分布 | 关键结论 |
|---|---|---|
| CSS Variables | 以 REPLACE 为主 | 蓝色 10 级色阶、星空/nebula 渐变、霓虹 glow、Pop Art 纹理、Fredoka/KaushanScript 全部 **DEPRECATE**；`--space-*` 值等价只需改名（ADAPT）；`--radius-*` **取值位移**（旧 md=8px→新 md=12px）不可只改名。**改哪里**：极光改 `global.css` 的 `.theme-aurora` 块（不是 `design-tokens.css`，见 Q10），紫漾改 `design-tokens-ziyan.css` |
| 主题切换 | KEEP + ADAPT | 保留 `useTheme` 的 class 机制 / localStorage / 系统偏好回退；交付包的 `:root`+`[data-theme]` 只是实验脚手架，**不得**直接落生产（否则浅色 token 会在 pop 之外泄漏） |
| 字体与排版 | REPLACE | Inter + Noto Sans SC；Inter 是否引入为新增外部字体请求 → 待裁决 |
| 全局布局 | ADAPT | 沿用 `GlobalHeader`/`GlobalFooter` 与现有路由；移动端需从抽屉菜单补底部导航（缺口） |
| Ant Design Vue | REPLACE（值）+ ADAPT（机制） | `--ant-primary-color` 等改指 `--vs-*`；**浮层（Modal/Drawer/Message/Select 下拉）是否被 CSS 变量方案覆盖未验证** → 待验证项。已确认全仓无 `ConfigProvider`/`darkAlgorithm`/`theme` prop，主题 100% 靠 CSS 变量；两个主题结构不对称——aurora 的 22 个 `--ant-*` 全是硬编码，pop 的 17 个已是 `var(--color-*)` 间接引用，逐项映射见 `token-map.md` §5.1 |
| 共享组件 | KEEP 为主 | 见 §5 |
| 页面局部样式 | ADAPT（量级最大） | 50/76 个 `.vue` 含硬编码色值 |

## 4. 玻璃材质验证结果

复用交付包 `docs/design/ds3/lab.html`（未新建 Playground）。环境：本机 Chrome 158（`playwright-core` 驱动系统 Chrome，`CSS.supports('backdrop-filter')` = true），1440×900 / 1920 / 768 / 390 / 320，双主题。

**实测计算样式与 `materials.md` 一致**（浅色）：G0 `rgb(255,255,255)` 无 backdrop；G1 `rgba(255,255,255,.84)` + `blur(8px) saturate(115%)`；G2 `rgba(255,255,255,.90)` + `blur(16px) saturate(125%)`；G3 `rgba(255,255,255,.60)` + `blur(12px) saturate(140%)`。深色同构（`.88/.92/.65`）。

**复杂图片底图上的文字可读性**（本轮新增验证：把已认可的概念稿 `references/pages/02-explore.png`、`01-landing.png` 作为真实底图铺在材质台下方，按字高采样 60 个像素点，合成后计算 WCAG sRGB 对比度）：

| 底图 / 主题 | G0 | G1 | G2 | G3 |
|---|---|---|---|---|
| explore / 浅 | 6.81 ✅ | 5.36 ✅ | 5.82 ✅ | **2.95 ❌ 低于 3:1** |
| explore / 深 | 9.74 ✅ | 6.84 ✅ | 8.55 ✅ | 4.39 ⚠️（未达 4.5:1；逐处验证后可用于大字号文字） |
| landing / 浅 | 6.81 ✅ | 6.60 ✅ | 6.69 ✅ | 5.80 ✅（仍需按实际底图复测） |
| landing / 深 | 9.74 ✅ | 6.89 ✅ | 7.80 ✅ | 3.42 ⚠️（未达 4.5:1；逐处验证后可用于大字号文字） |

> ⚠️ **2.95:1 的正确解读**：该值**低于 3:1**，因此**既不满足普通文字的 4.5:1，也不满足大字号文字的 3:1** —— 浅色主题 + 复杂图片底图下，G3 **不得承载任何文字**，必须改用局部实体底色、遮罩，或回退 G0/G2。本报告此前在 Q1 选项 (a) 中写"G3 仅限品牌主视觉与 ≥24px 大字"，按此实测该选项不成立，已按裁决更正。

其余检查：

- **实体回退**：`#stage.solid` 下 G0–G3 全部回落为 `--vs-surface` 实色、`backdrop-filter: none`、无阴影 → 行为正确。但这是**手动开关**触发的回退；`@supports` 包裹的样式块在不支持 `backdrop-filter` 时确实落回 `.glass` 的实体底色，逻辑成立（已读样式表确认 + 实测）。
- **响应式**：1920 / 1440 / 768 / 390 / 320 × 双主题共 10 个场景，`scrollWidth === clientWidth`，**无水平溢出**，无元素越界；390 与 320 下 `.stage` 转单列。
- **JS 异常**：0（页面 `pageerror` / `console.error` 均为空）。
- **控件几何**：lab 中按钮命中区 44px，符合触摸目标下限。

**关键截图**（`docs/design/ds3/evidence/`）：

| 文件 | 内容 |
|---|---|
| `01-lab-light-1440.png` | 紫漾主题材质台全貌（G0–G3 + 语义色板 + 排版控件） |
| `02-lab-dark-1440.png` | 极光主题材质台全貌 |
| `04-lab-dark-solid-fallback.png` | 深色实体回退状态 |
| `10-glass-over-explore-light.png` | **G3 文字可读性失败实例**（浅色主题 + 复杂底图） |
| `10-glass-over-explore-dark.png` | 同底图深色主题 |
| `07-mobile-light-390.png` | 390px 移动视口 |

**判断**：G0/G1/G2 的实际 CSS 效果与已认可参考（`foundations/02-glass.png`）一致，可信。**G3 按规范取值在复杂底图上不满足 4.5:1**（浅色最差 2.95:1，且**低于 3:1**，即大字号文字亦不满足），与规范自身"G3 不承载长正文"的说明方向一致，但 `materials.md` 此前未给出 G3 的数值下限 → 已裁决并写入 `materials.md`（见 §7-Q1）。

## 5. 可复用组件清单

**直接复用（不重写）**：antd 4.2.6 的 Button / Input / Select / Checkbox / Radio / Switch / Modal / Drawer / Dropdown / Popover / Tooltip / Skeleton / Empty / Table / Upload / message；`lucide-vue-next` 图标；`x-file-storage` 上传链路。

**仓库内既有可复用**（53 个 `.vue` 中相关者）：

| 组件 | 路径 | 处理 |
|---|---|---|
| 全局页头 / 页脚 | `components/GlobalHeader.vue`、`GlobalFooter.vue` | ADAPT（结构保留，视觉/断点适配） |
| 图片预览 | `components/ImagePreview.vue` | KEEP |
| 上传 | `components/PictureUpload.vue`、`UrlPictureUpload.vue` | KEEP |
| 批量操作 | `components/BatchEditPicture.vue` | KEEP |
| 图片裁剪 / 扩图 | `components/ImageCropper.vue`、`ImageOutPainting.vue` | KEEP |
| 分享弹窗 | `components/ShareModal.vue` | ADAPT（自绘 Modal → G2/G0） |
| 认证外壳 | `components/auth/AuthShell.vue`、`AuthSubmitButton.vue`、`AuthTextField.vue` | ADAPT |
| Agent 输入区 | `components/agent/AgentChatInput.vue`、`AgentResourcePanel.vue`、`SourceCard.vue`、`AssetResultCard.vue` | ADAPT（G2 输入区 + G0 正文） |
| Agent 设置 | `components/agent/settings/SettingsModal.vue` | ADAPT |
| 管理端 | `components/admin/AdminHeader.vue`、`AdminPageHeader.vue`、`AdminSidebar.vue` | KEEP（G0 高密度） |
| 用户中心 | `components/user-center/*` | ADAPT |
| 图表分析 | `components/analyze/*` | KEEP |

**缺口（VDS-31 才建）**：`GlassSurface`（G0–G3 + 能力检测回退）、`FilterChip`、`ImageCard`（统一图片卡）、`EmptyState` / `ErrorState` / `Skeleton` 三件套薄封装。

**需替换的旧“宇宙/氛围”视觉层**（新规范 MUST NOT 全屏发光、全站玻璃；品牌艺术单点、默认静态）：

| 组件 | 使用面 | 判定 |
|---|---|---|
| `components/EditorialAtmosphere.vue`（模糊光斑 + 网格 + 噪点 + 暗角） | `LandingPage` / `ExplorePage` / `SpaceDetailPage` / `AddPicturePage` | **REPLACE** |
| `components/backgrounds/GrainientBackground.vue`（Vue Bits，持续动画渐变） | `components/auth/AuthShell.vue` | **REPLACE** |
| `components/vue-bits/components/DomeGallery.vue`（Vue Bits，WebGL 3D 穹顶） | `pages/LandingPage.vue` | **REPLACE（归 VDS-31 范围 C，按实测决定保留品牌艺术或删除）**——与“不得常驻 WebGL”“LCP ≤2.5s”冲突，需实测 |

## 6. VDS-31 最小实施范围（已按裁决收窄）

**VDS-31 只做三块**，原则：不引入新 UI 框架，不预先重写全部组件，不新建截图体系。

**A. Token、主题、字体、Ant Design 映射及 Harness 一致性**

1. **先修 Q10**：harness 复用生产令牌，消除 `design-tokens.css` 副本漂移（`dist` 与 `dist-harness` 两个构建必须同步）。
2. **Token 层**：以 `DESIGN.md` 根 YAML 为唯一数值源，在 `.theme-pop`（`design-tokens-ziyan.css`）与 `.theme-aurora`（**`global.css` 的 `.theme-aurora` 块**）上派生 `--vs-*`；class 与 `data-theme` 属性两种挂载都要覆盖（Q11）；主题 class、`data-theme`、localStorage 与初始化时序不变。
3. **字体**：按 Q4 引入自托管 Inter WOFF2（不新增运行时 Google Fonts 依赖），移除 `award-page.css:7` 的重复 `@import`；渐进移除 Fredoka / Nunito / Noto Serif SC / KaushanScript（允许过渡别名，两段式落地见 `token-map.md` §3.3）。生产 Token、Ant Design 字体映射、51 个消费点与 Harness 保持一致。
4. **Ant Design 映射**：按 `token-map.md` §5.1 逐项改 `--ant-*` 引用；浮层（Modal/Drawer/Message/Select 下拉）的覆盖度在此步实测，决定是否需要 `ConfigProvider`（Q3）。
5. **禁用态**：补 `--vs-ink-disabled`，同时承接 `--ant-text-color-quaternary`（Q13）。
6. **JS 侧 Token 读取**：`readThemeColors()` 改为读 `--vs-*`；测试/开发环境读取失败即抛错，生产保留安全回退（Q12）。

**B. G0–G3 玻璃材质及基础交互样式**

- 按 `materials.md` 落地 G0–G3 四级材质、阴影 S1–S3 与光学边缘；`backdrop-filter` 不支持时回退实体 surface。
- **G3 承载文字须遵守 §7-Q1 的判定规则**，不满足则用局部实体底色、遮罩或回退 G0/G2。
- 基础交互样式：default/hover/pressed/focus-visible/disabled，以及选择态、加载态、错误态。

**C. 必要的共享 UI 组件建设**

- 复用现有组件与 Ant Design Vue，不引入新 UI 框架、不新增图标集。
- 建设清单：`GlassSurface`（含 G3 文字约束）、`FilterChip`、`ImageCard`、`EmptyState` / `ErrorState` / `Skeleton` 三件套；`GlobalHeader` 仅做主题与 Token 适配。
- 同时替换旧氛围视觉层（见 §5）：`EditorialAtmosphere`、`GrainientBackground`、`DomeGallery` —— 新规范 MUST NOT 全屏发光、全站玻璃、常驻 WebGL。

**明确不在 VDS-31 范围**：全局导航形态（底部导航归 **VDS-32**）、正式业务页面迁移（归后续里程碑）、Logo 矢量资产、新增常驻 CI 门禁、Playground 重建、全仓审计、全量截图矩阵。

**验收**：改前/改后对照复用已有的 `npm run shots:theme`（`frontend/e2e/theme-baseline.mjs`）；文本 ≥4.5:1、必要非文本 ≥3:1、键盘焦点/Esc/读屏名称、触摸目标；玻璃按最差底图验证。

## 7. 裁决与未决项

**状态：2026-11-29 产品负责人已裁决，Gate A 关闭。** 下表中"已裁决"项为本轮定案；"未决"项不阻塞 VDS-31 范围 A/B/C。

| # | 问题 | 裁决 |
|---|---|---|
| Q1 | **G3 与文字**：G3 取值（浅 .60 / 深 .65）在复杂底图上最差 2.95:1 | **已裁决**：保留当前 G3 材质参数与光学质感。G3 用于品牌艺术、装饰性光学表面与有限关键交互；**不得未经验证直接承载文字**（普通文字 ≥4.5:1、大字号 ≥3:1、必要非文本 ≥3:1）；不满足则用局部实体底色、遮罩，或回退 G0/G2。**2.95:1 低于 3:1 → 浅色复杂底图下 G3 不得承载任何文字**（本报告 §4 与 `materials.md` 已据此更正） |
| Q2 | 24 条 `orphaned-tokens` 告警 | **已裁决：接受**，不作为阻塞项 |
| Q3 | **Ant Design 浮层主题**：4.2.6 无 `ConfigProvider`，仅 CSS 变量覆盖 | **未决（不阻塞）**：归 VDS-31 范围 A 实测决定；必要时引入 `ConfigProvider` + `darkAlgorithm` |
| Q4 | **Inter 字体引入** | **已裁决**：批准引入 Inter，**优先自托管 WOFF2**，不新增运行时 Google Fonts 依赖；落地前核对许可证、资产体积、缓存与真实渲染。保留中文无衬线体系与 JetBrains Mono。渐进移除 Fredoka / Nunito / 旧编辑式衬线 / KaushanScript。**生产 Token、Ant Design 字体映射、消费点与 Harness 必须保持一致**。**允许安全的过渡兼容别名，不强制无意义的批量改名** → 字体改动可分两段落地（先改值、再迁移消费点），见 `token-map.md` §3.3 |
| Q5 | **移动底部导航** | **已裁决**：批准为移动端目标设计（<768px 优先"探索/空间/SpaceMind/我的"四入口，抽屉保留用于次级功能），**纳入 VDS-32，不在 VDS-31 实施**；注意安全区、软键盘、登录态与全屏预览场景。VDS-31 的 GlobalHeader 只做主题与 Token 适配 |
| Q6 | **主题命名与文案**：`useTheme.THEMES` 描述仍为"暗色科技风格/梦幻紫粉风格" | **未决（不阻塞）**：VDS-31 随 GlobalHeader 主题适配一并更新 |
| Q7 | **DESIGN.md 治理与旧侧车处置** | **已裁决**：根 DESIGN.md 替换为 DS3 候选契约，旧规范仅保留历史参考价值、不再并行生效；**不擅自删除未跟踪的本地文件**；正式规范与参考图均须 Git 跟踪（已完成：`docs/design/ds3/**` 已纳入跟踪，路径避开本地未跟踪文件）。旧侧车与两处未入库的旧实验设施（`docs/design/playground/`、`frontend/playground/`）**保留不删**，待后续归档；DS3 冻结后以 `docs/design/ds3/lab.html` 为唯一材质实验入口 |
| Q8 | **Logo**：仅图稿，无 SVG / 16px 清晰度 / 单色 / 商标检查 | **已裁决：暂定版本不阻塞后续开发**；正式矢量资产另行收口 |
| Q9 | `docs/design/ds3/tokens.css` 为手写派生件，与官方 `export css-vars` 口径不同 | **已收口（VDS-31）**：派生流程以根 YAML 为唯一数值源，生产语义层为 `styles/vs-tokens.css`，由 `npm run check:vs-tokens` 逐条校验；该候选件降为历史参考并就地注明命名差异（`--vs-muted`/`--vs-placeholder`/`--vs-on-accent` 在产线已改为 `--vs-ink-*`） |
| Q10 | **极光令牌两个副本已漂移**：生产源 `global.css` 的 `.theme-aurora` 块（222 变量），`design-tokens.css`（151 变量）只服务 `frontend/harness-src` | **已裁决：优先修复** → VDS-31 范围 A 的第一项：harness 复用生产令牌后，再派生 `--vs-*`；顺带处理 `design-tokens.css` 这个误导性文件名 |
| Q11 | **`data-theme` 属性在生产里是活的** | **已裁决：保留主题 class、`data-theme`、localStorage 与初始化语义**（`useTheme` 在 mount 前初始化以避免 FOUC 的时序不变）→ VDS-31 派生 `--vs-*` 时两种挂载方式都必须覆盖 |
| Q12 | **JS 侧按名读取旧 token**：`composables/diagramRenderers.ts:209` `readThemeColors()` | **已裁决**：测试与开发环境严格验证 Token（读取失败即抛错）；**生产保留安全的主题回退**（不抛错，回退到当前主题的安全值） |
| Q13 | **禁用态语义缺口出现两次**：`--color-text-disabled` 与 `--ant-text-color-quaternary` | **已裁决：补齐禁用态语义 Token**（新增 `--vs-ink-disabled`，同时承接 antd 的 quaternary 文本色） |
| — | 常驻 CI 门禁 | **已裁决：不新增**；一致性校验只落在既有测试与开发环境 |

**本轮已做出的最小修正/决策**（均可回退，均未触碰业务代码）：

1. 根 `DESIGN.md` 由旧档案馆规范替换为交付包的 DS3 候选契约；旧 2.0 保留在 Git 历史中（`origin/main` 的 `a6ac811`），避免两套互相冲突的视觉规范同时生效。
2. 交付包文档与 23 张参考图入库到 `docs/design/ds3/`，并**新增 `.gitignore` 定向放行规则**（`!/docs/design/ds3/...`），使规范与参考图被 Git 完整跟踪、消除断链；`docs/design/` 其余本地文件继续忽略。入库路径避免了与主工作区现有本地 `docs/design/*` 冲突，合并时不会覆盖未入库的本地工作。
3. `DESIGN.md` 与 `docs/design/ds3/README.md` 中的相对链接按新路径重写（`docs/design/X.md` → `docs/design/ds3/X.md`），仅路径调整，语义未改。
4. `AGENTS.md` 与 `CLAUDE.md` 的设计入口改指新规范文件（避免指向未跟踪的旧文件），并标注候选状态与 Gate A/B 边界。

## 8. 最终结论：**Go**

**2026-11-29 产品负责人已裁决，Gate A 关闭，VDS-30 收口。**

理由：

- 规范结构合法（官方 CLI 0 error），YAML 为唯一数值源，双主题语义对称，可直接派生 CSS 变量。
- 玻璃材质在真实浏览器可复现：G0/G1/G2 的计算样式与规范完全一致，在复杂图片底图上最差 5.36:1，满足 4.5:1；实体回退与 `backdrop-filter` 不支持时的回退路径成立；320–1920 五档视口双主题无横向溢出、无 JS 异常。
- 旧实现有明确落点：53 个组件中绝大多数可直接复用，迁移面集中在 Token 层与 50 个含硬编码色值的 `.vue`，路径清晰可分期。
- 视觉方向与已认可参考一致，未发现需要重新设计视觉语言的证据。

裁决后的落点（已写入对应文档）：

| 裁决 | 落点 |
|---|---|
| G3 规则与 2.95:1 更正 | `DESIGN.md` Elevation & Depth、`materials.md`「G3 承载文字的判定规则」、本报告 §4 与 §7-Q1 |
| Inter 自托管 WOFF2 + 过渡别名 | `DESIGN.md` Typography、`token-map.md` §3.1/§3.3、§0 裁决表 |
| 移动端底部导航归 VDS-32 | `token-map.md` §4、§0 裁决表、本报告 §6 |
| 根 `DESIGN.md` 治理与 Git 跟踪 | 已完成：`DESIGN.md` 换为 DS3 候选契约，旧规范只留历史；`docs/design/ds3/**`（含 23 张参考图）已纳入 Git 跟踪，无断链 |
| 接受 24 条 orphaned-tokens | 不再作为阻塞项 |
| Q10 优先修复 / 保留主题语义 / Q12 分环境校验 / Q13 禁用态 Token | `token-map.md` §0、§1、§5.1、§8，本报告 §6-A |
| Logo 不阻塞、不新增常驻 CI 门禁 | 留在 §6 范围外 |

**未决但不阻塞**：Q3（antd 浮层覆盖度）、Q6（主题文案）、Q9（派生流程口径）——均在 VDS-31 范围 A 内实测/落地，不阻塞开工。

**后续**：VDS-31 只做 A（Token/主题/字体/Ant 映射/Harness 一致性）、B（G0–G3 材质与基础交互）、C（必要共享组件）；全局导航归 VDS-32，正式业务页面归后续里程碑。本轮不自动合并、不部署、不启动 VDS-31。

---

附：本轮验证脚本与截图产物（未入库）：`%TEMP%/vds30/`（`lintenv/` 内含 `@google/design.md@0.4.0`、`shots.mjs`、`readability.mjs`）。关键截图已择要入库于 `docs/design/ds3/evidence/`。
