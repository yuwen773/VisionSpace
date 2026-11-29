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
| explore / 浅 | 6.81 ✅ | 5.36 ✅ | 5.82 ✅ | **2.95 ❌** |
| explore / 深 | 9.74 ✅ | 6.84 ✅ | 8.55 ✅ | 4.39 ⚠️（仅大字号） |
| landing / 浅 | 6.81 ✅ | 6.60 ✅ | 6.69 ✅ | 5.80 ✅ |
| landing / 深 | 9.74 ✅ | 6.89 ✅ | 7.80 ✅ | 3.42 ⚠️（仅大字号） |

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

**判断**：G0/G1/G2 的实际 CSS 效果与已认可参考（`foundations/02-glass.png`）一致，可信。**G3 按规范取值在复杂底图上不满足 4.5:1**（浅色 2.95:1），与规范自身"G3 不承载长正文"的文字说明方向一致，但 `materials.md` 未给出 G3 的数值下限 → 需裁决（见 §7-Q1）。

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
| `components/vue-bits/components/DomeGallery.vue`（Vue Bits，WebGL 3D 穹顶） | `pages/LandingPage.vue` | **REPLACE / 待裁决**（与“不得常驻 WebGL”“LCP ≤2.5s”冲突，需实测） |

## 6. VDS-31 最小实施范围

原则：不引入新 UI 框架，不预先重写全部组件，一页一任务。

1. **Token 层**：以 `DESIGN.md` 根 YAML 为唯一数值源，在 `.theme-pop`（`design-tokens-ziyan.css`）与 `.theme-aurora`（**`global.css` 的 `.theme-aurora` 块**，不是 `design-tokens.css`）上派生 `--vs-*`，并同步 `--ant-*` 覆盖；class 与 `data-theme` 属性两种挂载都要覆盖（Q11）。旧 `--color-*`/`--gradient-*`/`--shadow-glow-*`/`--pattern-*` 标记弃用但不立即删。同时先修 Q10（harness 令牌副本漂移）。
2. **字体**：移除 Fredoka / Nunito / Noto Serif SC 请求并删掉 `award-page.css:7` 的重复 `@import`（Noto Serif SC 当前被请求两次）；引入 Inter 400/500/600（或按裁决用系统栈）；删除自托管的 `KaushanScript-Regular.otf`（89,168 字节）与三条重复 `@font-face`。
   **必须作为原子单元一次提交**：token 层定义 + `antd-theme-ziyan.css` + 51 个 `var(--font-display)` 消费点 + harness 副本。理由：pop 的 antd 覆盖有 11 处 `--font-display` 而 aurora 有 0 处（用的是 `--font-body`），先换 token 层会让 antd 组件继续渲染 Fredoka，错位最明显的恰好是 pop 主题管辖的表面；且孤儿文件仍会进 `dist-harness`，只改生产会让两个构建漂移。逐点清单见 `token-map.md` §3.1/§3.2/§3.3。
3. **共享层**：GlobalHeader（含移动底部导航）→ `GlassSurface` / `FilterChip` / `ImageCard` / 状态三件套 → 高频控件（Button/IconButton/Input/Search/Dropdown/Dialog/Drawer）；同时替换旧氛围层 `EditorialAtmosphere`、`GrainientBackground`、`DomeGallery`（见 §5）。
4. **页面层**（按 `surfaces.md` 分批）：Explore 与 PictureDetail 优先 → 空间/SpaceMind → Auth/UserCenter → Admin 单独审计。
5. **验收**：每页同视口对照参考图，1440×900 与 390px 双主题为默认；文本 ≥4.5:1、必要非文本 ≥3:1、键盘焦点/Esc/读屏名称、触摸目标；玻璃按最差底图验证，失败即升填充不透明度或落 G0。**改前/改后对照直接复用已有的 `npm run shots:theme`（`frontend/e2e/theme-baseline.mjs`）**，不新建截图体系。
6. **不做**：不新增常驻 CI 门禁、不改分支保护、不自动合并或部署、不把概念稿的虚构统计/会员/第三方登录/医疗分析转为需求。

## 7. 未决问题与阻塞项

| # | 问题 | 影响 | 建议裁决 |
|---|---|---|---|
| Q1 | **G3 无正文可读性**：`materials.md` 的 G3 取值（浅 .60 / 深 .65）在复杂底图上最差 2.95:1（浅）。 | 高：直接决定 G3 能否承载文字 | 二选一：(a) 规范写明 **G3 仅限品牌主视觉与 ≥24px 大字**，不承载正文；(b) 提高 G3 填充不透明度至 ≥0.75 并复测。倾向 (a)，与“每个可视区域最多一处 G3”一致 |
| Q2 | 24 条 `orphaned-tokens` 告警 | 低 | 接受并登记；VDS-31 补一份可校验的“组件↔Token”引用表 |
| Q3 | **Ant Design 浮层主题**：4.2.6 无 `ConfigProvider`，仅 CSS 变量覆盖；Modal/Drawer/Message/Select 下拉的深色表现未验证 | 中 | VDS-31 第一步先做覆盖度实测；必要时引入 `ConfigProvider` + `darkAlgorithm` |
| Q4 | **Inter 字体引入**：新增 Google Fonts 请求，与“不得默认下载额外大字体包”的取舍 | 中 | 确认首屏性能预算；若不允许则用 `system-ui` 兜底，`--vs-type-*` 保留 Inter 优先级的声明。补充约束：`e2e/theme-baseline.mjs` 默认**拦截远程网页字体**（保证截图离线可重复），若引入 Inter，基线截图需加 `--with-web-fonts`，否则改前/改后对照会因字体回落而失真。另注意 `index.html` 的 css2 请求**多一个不存在的字族会让整条请求 404、全站字体一起回落**（该文件已有同类事故注释），新增 Inter 时字族列表必须一次写对 |
| Q5 | **移动底部导航**：现状是抽屉菜单，新规范要求 <768 底部导航 | 中 | 确认是否本轮实施，或在规范中标注“现有抽屉为已接受例外” |
| Q6 | **主题命名与文案**：`useTheme.THEMES` 描述仍为“暗色科技风格/梦幻紫粉风格”，与新方向不符 | 低 | VDS-31 随 GlobalHeader 一并更新 |
| Q7 | **旧侧车文档处置**：`docs/design/` 下的旧档案馆规范侧车（`components.md`、`interaction-patterns.md`、`accessibility.md`、`surfaces/*` 等）仍留在本地且未被 Git 跟踪；另有两处未入库的旧实验设施——`docs/design/playground/`（VDS-02 证据）与 `frontend/playground/`（VDS-02 实验场，编码的是旧规范的 A·B·C 方向） | 中 | 本轮不删（避免丢失未入库的本地工作）；VDS-31 归档或删除，避免与新规范并存。DS3 冻结后以 `docs/design/ds3/lab.html` 为唯一材质实验入口 |
| Q8 | **Logo**：仅图稿，无 SVG / 16px 清晰度 / 单色 / 商标检查 | 低（不阻塞组件工作） | 正式矢量资产另行收口 |
| Q9 | `docs/design/ds3/tokens.css` 为手写派生件，与官方 `export css-vars` 口径不同（缺 typography/components） | 低 | 明确派生流程以根 YAML 为准 |
| Q10 | **极光令牌有两个副本且已漂移**：生产源是 `global.css` 的 `.theme-aurora` 块（222 变量），`design-tokens.css`（151 变量）只服务 `frontend/harness-src` 的图表渲染验收。漂移实证：4 个 nebula 变量只存在于副本、75 个变量只存在于生产、7 处取值不同（4 个 `*-bg` 的 alpha `.15` vs `.12`、`--shadow-glow-purple`、`--shadow-glow-pink`、`--font-mono`） | 中：harness 的双主题验收读的可能是**已失效的**极光色板 | VDS-31 第一步先让 harness 复用生产令牌（或删除副本、改为引用 `global.css` 的变量），再派生 `--vs-*`；顺带把 `design-tokens.css` 这个误导性文件名处理掉 |
| Q11 | **`data-theme` 属性在生产里是活的**：`code-theme.css`、`AgentMessageList.vue`、`LeftSidebar.vue` 都用 `[data-theme='aurora'\|'pop']` 选择器。新 token 若只挂 class 会让代码高亮与 Agent 动画静默失效 | 低（只要落地时覆盖两种挂载即可） | VDS-31 派生 `--vs-*` 时同时覆盖 class 与属性；或统一收敛为 class 并同步改这些选择器 |
| Q12 | **JS 侧按名读取旧 token**：`composables/diagramRenderers.ts:209` 的 `readThemeColors()` 运行时读 `--color-bg-secondary/tertiary`、`--color-text-primary`、`--color-primary-500`、`--color-border-default` | 中：改名后不报错，图表会静默回退到硬编码浅色（深色主题下图表配色错误） | VDS-31 改 token 时同步改这 7 处 `pick()`；建议加一条断言，读取不到新 token 时抛错而不是回退 |
| Q13 | **弱文本语义缺口出现两次**：仓库自己的 `--color-text-disabled` 与 antd 的 `--ant-text-color-quaternary` 都无处安放（DS3 未定义禁用/最弱文本 token） | 低 | 新规范明说“禁用态不能用来呈现仍需阅读的唯一信息”，但仍需一个可读的禁用色。建议补 `--vs-ink-disabled`（不透明度或实色）并在 §5.1 映射中显式登记 |

**本轮已做出的最小修正/决策**（均可回退，均未触碰业务代码）：

1. 根 `DESIGN.md` 由旧档案馆规范替换为交付包的 DS3 候选契约；旧 2.0 保留在 Git 历史中（`origin/main` 的 `a6ac811`），避免两套互相冲突的视觉规范同时生效。
2. 交付包文档与 23 张参考图入库到 `docs/design/ds3/`，并**新增 `.gitignore` 定向放行规则**（`!/docs/design/ds3/...`），使规范与参考图被 Git 完整跟踪、消除断链；`docs/design/` 其余本地文件继续忽略。入库路径避免了与主工作区现有本地 `docs/design/*` 冲突，合并时不会覆盖未入库的本地工作。
3. `DESIGN.md` 与 `docs/design/ds3/README.md` 中的相对链接按新路径重写（`docs/design/X.md` → `docs/design/ds3/X.md`），仅路径调整，语义未改。
4. `AGENTS.md` 与 `CLAUDE.md` 的设计入口改指新规范文件（避免指向未跟踪的旧文件），并标注候选状态与 Gate A/B 边界。

## 8. 最终建议：**Go（附条件）**

理由：

- 规范结构合法（官方 CLI 0 error），YAML 为唯一数值源，双主题语义对称，可直接派生 CSS 变量。
- 玻璃材质在真实浏览器可复现：G0/G1/G2 的计算样式与规范完全一致，在复杂图片底图上最差 5.36:1，满足 4.5:1；实体回退与 `backdrop-filter` 不支持时的回退路径成立；320–1920 五档视口双主题无横向溢出、无 JS 异常。
- 旧实现有明确落点：53 个组件中绝大多数可直接复用，迁移面集中在 Token 层与 50 个含硬编码色值的 `.vue`，路径清晰可分期。
- 视觉方向与已认可参考一致，未发现需要重新设计视觉语言的证据。

放行条件（进入 VDS-31 前需产品负责人确认）：

1. **冻结 G3 规则**（Q1）——决定 G3 是否允许承载文字。
2. 确认 Inter 引入策略（Q4）与移动端形态（Q5）。
3. 确认“根 `DESIGN.md` 换为候选契约”这一处置是否可接受（旧规范只留历史，不再并行）。
4. Logo 维持暂定方向，不阻塞组件工作（Q8）。

未满足以上条件前，**不进入 VDS-31，不迁移任何正式 UI**。

---

附：本轮验证脚本与截图产物（未入库）：`%TEMP%/vds30/`（`lintenv/` 内含 `@google/design.md@0.4.0`、`shots.mjs`、`readability.mjs`）。关键截图已择要入库于 `docs/design/ds3/evidence/`。
