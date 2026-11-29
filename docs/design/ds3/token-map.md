# 新旧设计系统映射 · DS3 候选

状态：`CANDIDATE_BASELINE` · 2026-11-29 · 依据 `DESIGN.md`（DS3 候选契约）与仓库真实前端源码核对。

判定口径：

- **KEEP** — 现状可保留，按新规范改名或换值即可。
- **ADAPT** — 需适配（保留结构，改视觉/参数/断点）。
- **REPLACE** — 需替换（语义或结构不同，不能直接改名）。
- **DEPRECATE** — 后续废弃（新规范明确否决或无使用场景）。

本文件只建立映射，**不迁移任何业务代码**。实现属于 VDS-31。

## 0. 已冻结的产品裁决（2026-11-29，Gate A）

以下裁决已定案，本映射据此更新。裁决原文与影响见 [VDS-30 验证报告](VDS-30-verification-report.md) §7。

| 裁决 | 对本映射的影响 |
|---|---|
| **G3 保留现有参数**，用于品牌艺术、装饰性光学表面与有限关键交互；**不得未经验证直接承载文字**（普通 4.5:1 / 大字号 3:1 / 非文本 3:1），不满足则用局部实体底色、遮罩或回退 G0/G2 | §6 的 GlassSurface 组件必须暴露"是否承载文字"的显式约束；§4 的 ImageCard 等容器不得默认用 G3 |
| **Inter 批准引入，优先自托管 WOFF2，不新增运行时 Google Fonts 依赖**；保留中文无衬线与 JetBrains Mono；渐进移除 Fredoka / Nunito / 旧编辑式衬线 / KaushanScript；**生产 Token、Ant Design 字体映射、消费点与 Harness 必须一致**；**允许安全的过渡兼容别名，不强制无意义的批量改名** | §3 的字体改动面因此可分批：允许保留 `--font-display` 等旧名作为指向新栈的过渡别名，51 个消费点可分批迁移，不必一次性改名 |
| **移动端底部导航批准为目标设计**，<768px 优先"探索/空间/SpaceMind/我的"四入口，抽屉保留用于次级功能；**该项纳入 VDS-32，不在 VDS-31 实施** | §4 的移动底部导航条目从 VDS-31 范围移出；VDS-31 的 GlobalHeader 只做主题与 Token 适配 |
| **根 DESIGN.md 替换为 DS3 候选契约**，旧规范仅保留历史参考、不并行生效；不擅自删除未跟踪的本地文件；正式规范与参考图均须 Git 跟踪 | 本轮已完成（`docs/design/ds3/**` 已纳入跟踪，路径避开本地未跟踪文件） |
| 接受当前 24 条 `orphaned-tokens` warnings | 不再作为阻塞项 |
| **Q10 Harness 漂移优先修复** | VDS-31 范围 A 的第一项 |
| 保留主题 class、`data-theme`、localStorage 与初始化语义 | §2 的挂载方式与时序为冻结约束，不得改动 |
| **Q12** 在测试与开发环境严格验证 Token；生产保留安全的主题回退 | §8 的 `readThemeColors()` 改为：测试/开发环境读取失败即抛错，生产回退到安全主题值 |
| **Q13 补齐禁用态语义 Token** | 新增 `--vs-ink-disabled`，同时承接 `--ant-text-color-quaternary` |
| Logo 暂定版本不阻塞后续开发 | 视觉资产工作不进入 VDS-31 范围 A/B/C |
| 不新增常驻 CI 门禁 | 一致性校验只落在既有测试与开发环境，不新增 CI 门禁 |

---

## 1. CSS Variables / Token

现状来源：

| 文件 | 选择器 | 规模 | 角色 |
|---|---|---|---|
| `frontend/src/styles/global.css` 第 22–349 行的 `.theme-aurora` 块 | `.theme-aurora` | **222 个唯一变量** | **极光主题的生产令牌源**（`main.ts:16` 引入） |
| `frontend/src/styles/design-tokens-ziyan.css` | `.theme-pop` | **197 个变量** | **紫漾主题的生产令牌源**（经 `global-ziyan.css:6` 的 `@import` 引入） |
| `frontend/src/styles/design-tokens.css` | `.theme-aurora` | 273 行 / 151 个变量 | **非生产**：只被 `frontend/harness-src/main.ts:16`（图表渲染隔离验收入口）引入 |
| `global.css` / `global-ziyan.css` | 页面级全局样式 | — | 主题内基础排版与布局 |
| `antd-theme.css` / `antd-theme-ziyan.css` | `.theme-aurora` / `.theme-pop` | 22 / 17 个 `--ant-*` | Ant Design 变量覆盖 |
| `admin-theme.css` / `code-theme.css` / `signature.css` / `award-page.css` | 局部 | 106 / 0 / 100 / 36 个 | 管理端 / 代码块 / 签名 / 获奖页专属 |

> **陷阱**：`design-tokens.css` 文件名看起来是极光令牌源，实际不是。极光的生产令牌内联在 `global.css` 里；`design-tokens.css` 只是 harness 用的副本且已漂移（见 §1.1）。VDS-31 派生 `--vs-*` 时**必须改 `global.css` 的 `.theme-aurora` 块**与 `design-tokens-ziyan.css`，改 `design-tokens.css` 不生效。

### 1.1 `design-tokens.css` 与生产副本的漂移

以 `design-tokens.css`（harness 副本）为基准对比 `global.css`（生产副本）：

- **仅存在于副本**：4 个 nebula 变量（`--color-nebula-blue/purple/pink/cyan`）——生产环境根本没用到。
- **仅存在于生产**：75 个变量（如 `--color-primary`、`--color-coral*`、`--color-sunshine*`、`--color-mint*`、`--color-violet*`、`--color-gray-*`、`--bg-*`、`--border-*`、`--pattern-*`）。
- **取值漂移 7 处**：`--color-{success,warning,error,info}-bg` 的 alpha（`.15` vs `.12`）、`--shadow-glow-purple`（具体值 vs `var(--shadow-glow-md)`）、`--shadow-glow-pink`、`--font-mono`（`'Fira Code'` vs `'SF Mono','Consolas'`）。

影响：harness 的双主题验收按 `design-tokens.css` 取色，与生产实际渲染的极光色板不同 → **双主题验收读到的可能不是线上真实颜色**。登记为 Q10。

新规范来源：`DESIGN.md` 根 YAML（唯一数值源）+ `docs/design/ds3/tokens.css`（派生候选，非生产映射）。

| 现有 Token | 新 Token | 判定 | 说明 |
|---|---|---|---|
| `--color-bg-primary/secondary/tertiary/elevated/hover/active` | `--vs-canvas` / `--vs-surface` / `--vs-raised` | **REPLACE** | 三层底色语义重划；hover/active 属交互态，新规范落在组件状态而非底色 token |
| `--bg-primary/secondary/tertiary/card/hover/active`（紫漾侧同义异名） | 同上 | **REPLACE** | 同一语义两种命名，必须收敛到一套 |
| `--color-text-primary` | `--vs-ink` | REPLACE | 值换新（`#17182A` / `#F5F5FC`） |
| `--color-text-secondary` | `--vs-muted` | REPLACE | 同上 |
| `--color-text-tertiary` | `--vs-placeholder` | REPLACE | 新规范把“占位/弱提示”提到一等语义 |
| `--color-text-disabled` | （无对应） | **ADAPT（新增 `--vs-ink-disabled`）** | **已裁决（Q13）**：补齐禁用态语义 Token。同时承接 antd 的 `--ant-text-color-quaternary`（见 §5.1）。新规范仍要求“禁用态不能用来呈现仍需阅读的唯一信息” |
| `--color-text-inverse` / `--color-text-on-primary` | `--vs-on-accent` | REPLACE | 语义收敛为“强调色上的文字” |
| `--text-primary/secondary/tertiary/inverse`（**仅 pop**，值是**颜色**） | `--vs-ink` / `--vs-muted` / `--vs-placeholder` / `--vs-on-accent` | REPLACE | **命名空间陷阱**：pop 的 `--text-*` 同时装颜色与字号（`--text-xs..6xl` 是字号），aurora 的 `--text-*` 只有字号。批量改名极易串。另：pop 的 `--text-secondary` 是饱和紫 `#5b21b6` 而非中性灰 → 是语义变化，不是改名 |
| `--bg-primary/secondary/tertiary/card/hover/active`（pop 独有的第二套命名） | `--vs-canvas` / `--vs-surface` / `--vs-raised` | REPLACE | 与 aurora 的 `--color-bg-*` 是同一语义的两种命名，必须收敛成一套 |
| `--border-default/subtle/strong/accent/light/bold`（pop） | `--vs-rule` / `--vs-control-border` | REPLACE | 装饰分割 vs 控件边界，新规范已拆成两个语义 |
| `--color-border-subtle/default/strong` | `--vs-rule` | REPLACE | 装饰分割线 |
| （无） | `--vs-control-border` | **ADAPT（新增）** | 新规范要求“必要可辨识控件边界”独立于装饰分割 |
| （无） | `--vs-focus` | **ADAPT（新增）** | 2px 焦点轮廓专用色，现靠浏览器默认或 `--ant-*` 混用 |
| `--color-primary-50..900`（蓝） | `--vs-accent` | **REPLACE** | 蓝色主色 `#2268f5` → 紫 `#6D28D9`（浅）/ `#C4B5FD`（深） |
| `--color-secondary-50..900`（紫） | `--vs-accent-hover/pressed` | REPLACE | 10 级色阶无使用场景，折叠为 3 态 |
| `--color-accent-pink/cyan/purple(-light/-dark)` | （无） | **DEPRECATE** | 新规范“紫色为唯一常规交互强调色”，青/蓝/粉只允许出现在品牌艺术或功能状态 |
| `--color-nebula-*` / `--color-star-*` | （无） | **DEPRECATE** | 星空装饰方向被新规范否决 |
| `--gradient-aurora/aurora-subtle/deep-space/cosmic/mesh/card/card-hover/glow-*` | （无，材质层另算） | **DEPRECATE** | “全屏发光 / 紫色滤镜”属 MUST NOT |
| `--gradient-pop/cream/rose/violet/sunset`（紫漾） | （无） | **DEPRECATE** | 同上 |
| `--pattern-dots/pattern-dots-subtle/pattern-grid` | （无） | **DEPRECATE** | 旧 Pop Art 纹理，与“内容优先”冲突 |
| `--shadow-glow-sm/md/lg/purple/cyan/pink` | （无） | **DEPRECATE** | 霓虹光晕不能代替边界（`DESIGN.md` Elevation & Depth） |
| `--shadow-sm/md/lg/xl/2xl/inner` | S1/S2/S3（`materials.md`） | **REPLACE** | 新候选：`0 2px 8px` / `0 8px 24px` / `0 16px 40px`，浅深两套 rgba |
| `--shadow-pop/pop-lg`（紫漾） | 同上 | REPLACE | 同上 |
| `--glass-bg` / `--glass-bg-light` | G1/G2/G3 的 `rgba(var(--glass-rgb), α)` | **REPLACE** | 现为固定深蓝底；新规范主题内填色必须跟随 `--vs-surface`/`--vs-canvas` |
| `--glass-blur` (20px/180%) / `--glass-blur-light` (12px/150%) | G1 `blur(8px) saturate(115%)`、G2 `blur(16px) saturate(125%)`、G3 `blur(12px) saturate(140%)` | **REPLACE** | 新规范限定四级材质，禁止叠套 blur |
| `--space-1..32`（rem，4px 基数） | `--vs-space-4..80`（px，4px 基数） | **ADAPT** | 数值等价，直接换算；命名字改为语义（`space-4`=4px … `space-80`=80px），旧 `space-32`=128px 无对应 |
| `--radius-xs..3xl/full`（rem） | `--vs-radius-none/xs/sm/md/lg/xl/brand/pill`（px） | **REPLACE** | **取值位移**：旧 md=8px → 新 md=12px；旧 sm=6px → 新 sm=8px；旧 lg=12px → 新 lg=16px；旧 xl=16px → 新 xl=24px；旧 2xl=24px → 新 brand=32px；9999px → pill=999px。不可只改名 |
| `--text-xs..7xl`（12–72px 七级） | `--vs-type-caption/body/body-large/title/section-title/page-title/hero(-mobile)` | **REPLACE** | 新规范上限 hero 44/32、page-title 24/32；旧 36–72px 巨型层级整体废弃 |
| `--font-display: Fredoka` / `--font-brand: KaushanScript` | （无） | **DEPRECATE** | 新规范禁止手写体/品牌装饰字 |
| `--font-body: Nunito` | `--vs-type-*`（Inter + Noto Sans SC） | **REPLACE** | 字体族与字重分级都变 |
| `--font-heading` / `--font-semibold` / `--font-bold` / `--font-extrabold` | `--vs-type-*` 内联字重（400/500/600） | REPLACE | 700+ 仅限有限品牌场景 |
| `--font-mono: JetBrains Mono` | `--vs-type-code` | **KEEP** | 同字体，13px/20px |
| `--leading-tight..loose` | 写在 `--vs-type-*` 内 | KEEP（合并） | 合并进排版 token |
| `--transition-fast/base/slow/slower` | hover 120 / pressed 80 / focus 150 / 状态 200 / 浮层进 200 出 150 | **ADAPT** | `fast(150)`/`base(200)` 可留；需补 120/80 与浮层退出 150 |
| `--ease-in/out/in-out/spring/bounce` | 同名 | **KEEP** | 新规范推荐 ease-out，现有 `--ease-out` 可用；spring/bounce 无使用场景（可选保留） |
| `--z-dropdown..tooltip` | 同名 | **KEEP** | 与 Ant Design 层级一致，无需变 |
| `--container-sm..2xl` | 同名 | **KEEP** | 桌面边距由 Layout 规则约束，容器宽度不变 |
| `--color-success/warning/error/info`(+light/bg) | `--vs-success/warning/danger/info` | **REPLACE**（值） / KEEP（语义） | 值全换：浅 `#047857/#92400E/#B91C1C/#1D4ED8`，深 `#6EE7B7/#FCD34D/#FCA5A5/#93C5FD`；`error` → `danger` 改名 |
| （无） | `--vs-accent-soft` | **ADAPT（新增）** | 选中态 chip 底色，浅 `#EDE5FF` / 深 `#352653` |
| （无） | `--glass-rgb` / `--shadow-rgb` | **ADAPT（新增）** | 材质层需要 RGB 三元组才能拼 `rgba()`；注意 `--glass-rgb` 是**填充色**，不是底图透光率 |

## 2. 主题切换机制

| 现状（工程事实） | 新规范 | 判定 |
|---|---|---|
| `frontend/src/composables/useTheme.ts`：`ThemeType = 'aurora' \| 'pop'`；**同时**做两件事——`<html>` 的 class 切换（`classList.add('theme-aurora'\|'theme-pop')`，L63-64）与 `data-theme` 属性（`setAttribute('data-theme', theme)`，L75/L104）；localStorage key `ycloud-theme`；无用户选择时跟随 `prefers-color-scheme`（深→aurora / 浅→pop），默认值 `'pop'` | `docs/design/ds3/tokens.css` 用 `:root`（浅）+ `[data-theme="dark"]`（深）；`lab.html` 用 `document.documentElement.dataset.theme` | **ADAPT** |
| 主题 id 与显示名：`aurora` = 极光（暗）、`pop` = 紫漾（浅） | 新规范命名：紫漾 = Light、极光 = Dark | **KEEP**（id 与中文名一致，仅 Light/Dark 标注需补） |
| `THEMES` 描述文案：“暗色科技风格”“梦幻紫粉风格” | 新规范描述为“克制光影、现代无衬线、内容优先” | **ADAPT**（文案） |
| 无首访强制主题规则 | 落地页首访强制极光（历史约定） | **ADAPT**（需产品确认是否保留） |

要点：

- `docs/design/ds3/tokens.css` 的 `:root` + `[data-theme="dark"]` 是**实验脚手架**，不能直接落到生产——它会让浅色 token 在 `pop` 之外也生效。落地时应把新 token 挂到既有的 `.theme-pop` / `.theme-aurora` 两个 class 上，保留 `useTheme` 现有机制、localStorage key 与系统偏好回退（避免两套切换机制并存）。`data-theme` 属性仅在 lab 内使用。
- **但 `data-theme` 属性在生产里是活的**：`code-theme.css`（代码高亮）与 `components/agent/AgentMessageList.vue`、`components/agent/LeftSidebar.vue` 都用 `[data-theme='aurora'|'pop']` 选择器。因此新 `--vs-*` 落地时，**class 与属性两种挂载方式都要覆盖**；若要收敛成只用 class，必须同步改这些选择器，否则代码高亮与 Agent 动画会静默失效。
- **首屏时序**：`main.ts:35-36` 在 `app.mount('#app')`（L45）**之前**调用 `initTheme()`，注释写明“必须在 mount 之前，避免 FOUC”。新 token 必须随 `main.ts` 的 CSS import 在首屏样式表里就位；若改成运行时注入或异步加载，会重新引入闪白。
- **属性值的 id 仍是 `aurora`/`pop`**：`applyTheme` 写的是 `data-theme="aurora|pop"`，不是 `light|dark`。DS3 的“紫漾 Light / 极光 Dark”只是语义标签，不要把 id 改成 `light`/`dark`，否则所有 `[data-theme='aurora']` 选择器与 localStorage 存量值一起失效。
- 另注：`initTheme()` 对系统推导出的主题调用 `applyTheme(theme, false)`，**不写入 localStorage**，用户显式选择才持久化——这条语义在换 Token 时不要动。

## 3. 字体与排版

| 现状 | 新规范 | 判定 |
|---|---|---|
| `frontend/index.html` 引入 Google Fonts：`Fredoka`、`Nunito`、`JetBrains Mono`、`Noto Serif SC`、`Noto Sans SC`（`fonts.googleapis.cn`） | Inter 优先（拉丁）+ Noto Sans SC / PingFang SC / Microsoft YaHei 承载中文；等宽仅用于代码 | **ADAPT** |
| `--font-display` 衬线（`Noto Serif SC`）用于标题 | 禁止大衬线、等宽眉标 | **DEPRECATE** |
| 页面字号阶梯 `--text-xs..7xl` | `--vs-type-*` 语义层级（caption 12 / body 14 / body-large 16 / title 16 / section-title 18 / page-title 24 / hero 44、移动 hero 32） | **REPLACE** |
| `Noto Serif SC` / `Fredoka` / `Nunito` 的网络请求 | 新规范“不得默认下载额外大字体包” | **DEPRECATE**（移除请求） |
| — | Inter 400/500/600 | **已裁决（Q4）**：批准引入 Inter，**优先自托管 WOFF2**，不新增运行时 Google Fonts 依赖；落地前核对许可证、资产体积、缓存与真实渲染 |

### 3.1 字体替换的实际改动面

`index.html` 用**一条** css2 请求拉 5 个字族（Fredoka / Nunito / JetBrains Mono / Noto Serif SC / Noto Sans SC），所以“换字体”是删一个 URL 里的参数，而不是删请求。删除后必须同时处理下面这些引用点，否则会静默回退成系统字体：

| 字体 | 引用点 | 处理 |
|---|---|---|
| `Fredoka` | `--font-display`：`global.css:184`、`design-tokens.css:205`、`design-tokens-ziyan.css:186` | 整条废弃（新规范禁手写体/装饰字） |
| `Nunito` | `--font-body`（同上三处）、`award-page.css:25` `--aw-sans`、`pages/admin/DashboardPage.vue:436,512`（ECharts `fontFamily`） | 改指 `--vs-type-*` 栈；ECharts 两处是 JS 内字面量，不会随 token 自动变 |
| `Noto Serif SC` | **页面级**：`ExplorePage.vue:1070` `--ex-serif`、`LandingPage.vue:595` `--lp-serif`、`UserCenterPage.vue:392` `--uc-serif`、`award-page.css:24` `--aw-serif`、`admin-theme.css:87` `--admin-serif`，另 `AuthShell.vue:241,553` 直接写 `font-family`；另有三处 `--font-display` | **页面级衬线变量是新规范明确要废弃的“巨型衬线标题”来源**，替换时必须逐个改，不能只删字体链接 |
| `Noto Sans SC` | `admin-theme.css:86`、`ExplorePage.vue:1071`、`LandingPage.vue:596`、`UserCenterPage.vue:393` | **保留**（中文正文主力） |
| `JetBrains Mono` | `DashboardPage.vue:424`、`ExplorePage.vue:1072`、`LandingPage.vue:597`、`UserCenterPage.vue:394`、`--font-mono`（三处 token 文件） | **保留**（等宽仅代码与真实技术标识） |
| `KaushanScript` | `--font-brand`（**3 处定义**：`global.css:187`、`design-tokens-ziyan.css:189`、`design-tokens.css:208`）→ **3 处使用**：`GlobalHeader.vue:762`、`GlobalFooter.vue:100`、`AuthShell.vue:168` | **REPLACE（需删资产）**：**不是**死引用——它自托管在 `src/assets/font/KaushanScript-Regular.otf`（89,168 字节，SIL OFL），三条 `@font-face`（`global.css:13-21`、`global-ziyan.css:9-16`、`design-tokens-ziyan.css:294-300`）**在构建产物里重复 3 次**指向同一资产。新规范无品牌字体 → 删资产 + 删 3 条 `@font-face` + 删 3 处定义 + 改 3 处使用 = **10 处编辑**。注意 `design-tokens.css:208` 是孤儿文件里的定义，但它仍会进 `dist-harness` 构建（`harness-src/vite.config.ts:29` 的 `outDir`）→ 只清理生产会让 harness 构建与生产漂移，与 Q10 是同一件事，两处必须同一次提交改完。**允许过渡别名（Q4）**：可先把 `--font-brand` 改指新字体栈、保留旧名一段时间，再分批删除资产与 `@font-face`，无需一次性清干净 |

### 3.2 运行时字体加载事实（依据生产构建产物 `frontend/dist`，2026-11-29 13:11）

- **五个字族在生产构建里都是真实网络请求**：`dist/index.html:36` 的 css2 `<link>` 原样保留，位于 `<head>`、无条件、渲染阻塞。Google `css2` 会为**请求到的每个字族**返回 `@font-face`，无论有没有规则用到 → 该样式表请求恒发。
- **Noto Serif SC 被请求了两次**：`award-page.css:7` 的 `@import url('https://fonts.googleapis.cn/css2?family=Noto+Serif+SC:...')` 在构建产物 `dist/assets/index-*.css` 中**原样保留**（Vite 不内联外部绝对 URL），多一次样式表请求与一次 `@font-face` 解析。这与 `index.html` 注释里记录的 KaushanScript 属同类缺陷，只是从未在 Noto Serif SC 上修掉。
- **Fredoka 不是廉价删除**：`var(--font-display)` 有 **51 个消费点**，分布在 25 个文件（21 个 `.vue` + 4 个 CSS，含 `antd-theme-ziyan.css` 11 处）。若只在新规范里标注 Deprecated 而不改这 51 处，字族仍会被下载，换字体省不下任何东西——这是 VDS-31 的工作量来源，不是一次改链接。
- **Self-hosting 现状**：只有 KaushanScript 是本地资产；无 `@fontsource/*` 依赖、无子集化，除 `font-display: swap` 外无字体调优。Google 按 `unicode-range` 分片，中文字族只下载覆盖实际渲染字形的分片 → 字节成本按页计，但**样式表请求是固定的**。
- 若引入 Inter，注意 CSP：`dist/index.html:4` 的 `style-src` 已放行 `fonts.googleapis.cn` / `fonts.googleapis.com` / `fonts.gstatic.cn`，`font-src` 放行 `fonts.gstatic.com` / `fonts.gstatic.cn`。改用自托管则可同时移除这些外部域名（安全面收窄），但需自行处理子集化与缓存。

### 3.3 字体替换的原子单元（硬性排序规则）

字体替换**不能**拆成“先换 token 层、后清理消费点”两步，原因有三：

1. **两个主题不对称**：`antd-theme-ziyan.css`（pop）有 11 处 `var(--font-display)`，`antd-theme.css`（aurora）**0 处**——aurora 的 antd 覆盖用的是 `var(--font-body)`（7 处）。即 Fredoka 只经由 pop 主题进入 Ant 的按钮/标签/菜单内部。先改 token 层会让 antd 组件继续渲染 Fredoka，而其余元素已换成新字体，**错位最明显的恰好是 pop 主题管辖的表面**。
2. **消费点分散**：`var(--font-display)` 共 51 处 / 25 个文件，横跨 antd 覆盖、agent、analyze 与业务页面，任何“漏改”都会在某个角落留下旧字体。
3. **harness 与生产双构建**：孤儿文件 `design-tokens.css` 仍会进 `dist-harness`（`harness-src/vite.config.ts:29`），只改生产会让两个构建漂移（Q10）。

因此原子单元 = **token 层定义 + `antd-theme-ziyan.css` + 51 个消费点 + harness 副本**，一次提交一起动。

**但裁决允许过渡别名（Q4）**，因此上条不必理解为“必须一次性搬完 51 处”。可接受的两段式路径：

1. **第一步（原子，必须）**：在生产与 harness 的 token 层把 `--font-display` / `--font-body` / `--font-brand` 改指新字体栈（Inter 自托管 + 中文无衬线 + JetBrains Mono），并让 `antd-theme-ziyan.css` 的 11 处与 `--font-body` 的 7 处读到新栈。此时字体外观已在所有主题一致落地，51 个消费点**不需要改名**——它们读的是变量，值已变。
2. **第二步（可分批）**：把 51 个消费点从 `--font-display` 迁移到新的语义名，并逐步删除旧别名、Fredoka/Nunito/Noto Serif SC 的请求与 KaushanScript 资产。

两段之间不允许出现“生产已换、harness 未换”或“token 层已换、antd 覆盖仍指向旧栈”的中间态——那正是 Q10 与本页 §3.3 第 1 条描述的漂移。

另注：`index.html` 该 `<link>` 上方已有注释记录过一次事故——“css2 对不认识的字族整条报错，品牌字体因此全部回退成系统字体”。因此新增 Inter 时**必须一次性把字族列表写对**，多一个不存在的字族会让整条请求 404，全站字体一起回落。

## 4. 全局布局

| 现状 | 新规范 | 判定 |
|---|---|---|
| `components/GlobalHeader.vue` + `components/GlobalFooter.vue`；页头吸顶（`.layout-header`），`#basicLayout` 用 `overflow-x: clip` 防止横向裁切 | 单一定局导航：品牌左 / 探索·空间·SpaceMind 中 / 用户操作右；默认高 60px，悬浮外边距 12–24px；Workspace 可贴顶；<768 底部导航 | **ADAPT** |
| 现有导航项：首页、探索、✦ SpaceMind、创建图片、创建空间、私人空间、团队空间、用户菜单、主题切换 | 新规范要求导航只显示真实可用入口，创作类附加入口需产品授权 | **ADAPT**（保留现有真实功能入口；“创建图片/创建空间”是否留在全局导航待产品确认） |
| 19 个页面路由（`pages/*.vue`），Explore / SpaceDetail / PictureDetail / MySpace / AgentChat / UserCenter / Auth / Admin 等 | `surfaces.md` 九类表面契约，与现有路由一一对应 | **KEEP**（路由与权限契约不变） |
| 桌面侧栏 224px / 可折叠 64px | 新规范数值一致 | **KEEP** |
| — | 移动底部导航（探索、空间、SpaceMind、我的） | **已裁决（Q5）：目标设计已批准，但归 VDS-32，不在 VDS-31 实施。** `GlobalHeader.vue` 现有移动端为抽屉菜单；VDS-31 只做主题与 Token 适配，不改导航形态。VDS-32 需注意安全区、软键盘、登录态与全屏预览场景 |

## 5. Ant Design Vue 主题配置

| 现状 | 新规范 | 判定 |
|---|---|---|
| `ant-design-vue@4.2.6`；**无** `ConfigProvider` token 配置（`main.ts` 只 `import Antd, { message }` + `reset.css`） | 组件走新 token | **ADAPT** |
| 主题靠 CSS 变量覆盖：`styles/antd-theme.css`（`.theme-aurora`，`--ant-primary-color: #2268f5`）+ `styles/antd-theme-ziyan.css`（`.theme-pop`） | `--vs-*` 为唯一数值源 | **REPLACE**（主色值）+ **ADAPT**（机制） |
| `--ant-*` 覆盖只覆盖部分组件 | 需要覆盖浮层（Modal / Drawer / Message / Tooltip / Select 下拉） | **待验证**：antd 4.2.6 的 CSS 变量方案对浮层内部样式覆盖不完整，可能需要引入 `ConfigProvider` + `darkAlgorithm`（深色主题）作为补充；需在 VDS-31 用实测确认，本轮未验证 |
| `message` 直接从 antd 引入 | Toast 只承载辅助信息 | **KEEP**（用法约束） |

### 5.1 `--ant-*` → `--vs-*` 逐项映射

现状两个主题的 antd 覆盖**结构不对称**：`.theme-aurora`（`antd-theme.css:7`，22 个变量）全部是硬编码 hex/rgba；`.theme-pop`（`antd-theme-ziyan.css:7`，17 个变量）已经是 `var(--color-*)` / `var(--bg-*)` / `var(--border-*)` 的间接引用。DS3 要做的正是把**两边都**接到 `--vs-*` 上——pop 侧照现有模式改引用，aurora 侧照 pop 的模式改成引用。

| `--ant-*` | 现状（aurora / pop） | 新 Token | 备注 |
|---|---|---|---|
| `--ant-primary-color` | `#2268f5` / `var(--color-primary)` | `--vs-accent` | 蓝色 → 紫 `#6D28D9` / `#C4B5FD` |
| `--ant-primary-color-hover` | `#4485ff` / `var(--color-primary-light)` | `--vs-accent-hover` | 值全换 |
| `--ant-primary-color-active` | `#0a4ee6` / `var(--color-primary-dark)` | `--vs-accent-pressed` | 值全换 |
| `--ant-primary-color-bg` | `rgba(34,104,245,.12)` / `rgba(168,85,247,.1)` | **无直接对应** | antd 用“主色的 12% 淡色底”，DS3 的 `--vs-accent-soft` 是**实色**（`#EDE5FF`/`#352653`）。需二者并存：`--vs-accent-soft` 供选中态 chip，`--ant-primary-color-bg` 由主色按 alpha 派生（如 `color-mix(in srgb, var(--vs-accent) 12%, transparent)`） |
| `--ant-success-color` | `#10b981` / `var(--color-success)` | `--vs-success` | 值换 `#047857`/`#6EE7B7` |
| `--ant-warning-color` | `#f59e0b` / `#f59e0b` | `--vs-warning` | 值换 `#92400E`/`#FCD34D` |
| `--ant-error-color` | `#ef4444` / `var(--color-rose)` | `--vs-danger` | **语义变化**：pop 侧现状是玫瑰粉，新规范危险色必须是红 `#B91C1C`/`#FCA5A5` |
| `--ant-info-color` | `#3b82f6` / `var(--color-violet)` | `--vs-info` | **语义变化**：pop 侧现状是紫，新规范 info 是蓝 `#1D4ED8`/`#93C5FD` |
| `--ant-text-color` | `#f8fafc` / `var(--text-primary)` | `--vs-ink` | 值换 |
| `--ant-text-color-secondary` | `#cbd5e1` / `var(--text-secondary)` | `--vs-muted` | 值换；pop 现状是饱和紫，非中性灰 |
| `--ant-text-color-tertiary` | `#94a3b8` / `var(--text-tertiary)` | `--vs-placeholder` | 值换 |
| `--ant-text-color-quaternary` | `#64748b` / （pop 未定义） | `--vs-ink-disabled` | **已裁决（Q13）**：补齐禁用态语义 Token，与仓库自己的 `--color-text-disabled` 是同一个缺口，两处一起收口 |
| `--ant-bg-color` | `#030712` / `var(--bg-primary)` | `--vs-canvas` | 值换 |
| `--ant-bg-color-container` | `#0a0f1a` / `var(--bg-card)` | `--vs-surface` | 值换 |
| `--ant-bg-color-elevated` | `#111827` / `var(--bg-secondary)` | `--vs-raised` | 值换 |
| `--ant-bg-color-spotlight` | `rgba(148,163,184,.05)` / `var(--bg-hover)` | **无对应** | hover 高亮底色；可用 `--vs-raised` 或主色淡色底派生 |
| `--ant-border-color` | `rgba(148,163,184,.15)` / `var(--border-default)` | `--vs-control-border` | 控件边界；装饰分割另走 `--vs-rule` |
| `--ant-border-color-split` | `rgba(148,163,184,.08)` / `var(--border-subtle)` | `--vs-rule` | 装饰分割 |
| `--ant-fill-content` | `rgba(148,163,184,.08)` / （pop 未定义） | `--vs-raised` | 填充 |
| `--ant-fill-with-quote` | `rgba(148,163,184,.12)` / （pop 未定义） | `--vs-raised` | 填充 |
| `--ant-box-shadow-secondary` | `0 4px 6px -1px rgba(0,0,0,.6)` / （pop 未定义） | S1 | 新候选 `0 2px 8px rgba(30,26,70,.08)` / `rgba(0,0,0,.20)` |
| `--ant-box-shadow-tertiary` | `0 10px 15px -3px rgba(0,0,0,.7)` / （pop 未定义） | S2 | 新候选 `0 8px 24px rgba(30,26,70,.12)` / `rgba(0,0,0,.32)` |

另注：`antd-theme.css` 还有一段 `.ant-layout* { background: transparent }` 的组件级覆盖（把 antd 布局底色让位给自定义背景）。DS3 下这条与“全屏发光/星空底”绑定，替换氛围层时需一并复核（见 §6.1）。

## 6. 共享组件

现状：`frontend/src/components/` 共 53 个 `.vue`。**不新建 UI 框架**，优先复用 antd + 既有组件。

| 目标组件 | 现状可复用实现 | 判定 | VDS-31 最小动作 |
|---|---|---|---|
| Button | antd `a-button`（无自有封装） | KEEP（antd）+ ADAPT（token） | 用 `--vs-*` 覆盖尺寸 40px / 触摸 44px、圆角 `--vs-radius-md`、状态色 |
| IconButton | antd `a-button` + `lucide-vue-next` | KEEP | 补 `aria-label` 规范与 24/44px 命中区 |
| Input / Search | antd `a-input`；`pages/ExplorePage.vue` 内联搜索 | KEEP | 统一 44px（表单）/ 48px（搜索，pill 圆角）；搜索区用 G1 |
| Filter Chips | antd `a-tag` / `a-radio-group` 可用；**无**统一 chip 封装 | **ADAPT（新增）** | 补 `FilterChip`：选中 = `--vs-accent-soft` 底 + `--vs-accent` 字，pill 圆角，32px |
| Glass Surface | 无组件；仅 CSS 变量 `--glass-*` | **REPLACE + ADAPT（新增）** | 补 `GlassSurface`（level G0–G3 变体 + `backdrop-filter` 不支持时自动落到实体 surface）。**承载文字时必须暴露 G3 约束**：G3 未经验证不得承载文字（普通 4.5:1 / 大字号 3:1 / 非文本 3:1），不满足时用局部实体底色、遮罩或回退 G0/G2——见 [materials.md](materials.md) 的 G3 判定规则与实测边界 |
| Dropdown / Popover | antd `a-dropdown` / `a-popover` | KEEP | 覆盖为 G2；核对 Esc/外点关闭与焦点归还（Ant 4.2.6 已知陷阱：横向菜单需 `disabled-overflow`，Drawer 用 `root-class-name`） |
| Dialog / Drawer | antd `a-modal` / `a-drawer`；`components/ShareModal.vue`、`components/agent/settings/SettingsModal.vue` 自绘 | KEEP（antd）+ ADAPT（局部自绘 Modal） | 覆盖为 G2 或高不透明度 G0；移动端全屏/底部面板 |
| Image Card | 业务卡散落在 `pages/ExplorePage.vue` 等处，**无**统一封装 | **ADAPT（新增）** | 补 `ImageCard`：12px 圆角、无常驻外卡壳、固定宽高比、失败占位与重试 |
| Toast | antd `message`（`main.ts` 已引入） | KEEP | 补“不承载唯一重要信息”的使用约束 |
| Skeleton / Empty / Error | antd `a-skeleton` / `a-empty` 可用；业务侧有零散空态文案 | **ADAPT（新增薄封装）** | 补三件套统一形态；**不得**出现假作品、假统计 |

其他既有组件保持原样，不在本轮范围：`GlobalHeader`、`GlobalFooter`、`ImagePreview`、`PictureUpload`/`UrlPictureUpload`、`BatchEditPicture`、`ImageCropper`、`ImageOutPainting`、`auth/*`、`agent/*`、`admin/*`、`user-center/*`、`analyze/*`。

### 6.1 旧“宇宙 / 氛围”视觉层（新规范明确否决）

这层是旧档案馆方向的视觉资产，与 DS3 的“内容优先、克制光影、品牌艺术单点出现”直接冲突：

| 组件 | 来源与现状 | 使用面 | 判定 | 依据 |
|---|---|---|---|---|
| `components/EditorialAtmosphere.vue` | 固定底层 + 模糊光斑 + 细网格 + 噪点 + 暗角（`aw-aurora-1..3`），变体 `landing`/`explore`/`award` | `LandingPage`、`ExplorePage`、`SpaceDetailPage`、`AddPicturePage`（另有 `components/__tests__/EditorialAtmosphere.spec.ts`） | **REPLACE** | 新规范 MUST NOT“全屏发光”“全站玻璃”；品牌艺术只允许一处且“默认静态” |
| `components/backgrounds/GrainientBackground.vue` | vendor 自 Vue Bits（Grainient，MIT + Commons Clause），**持续动画**渐变背景 | `components/auth/AuthShell.vue` | **REPLACE** | 认证页应安静、聚焦表单；且“不做长时间自动循环”“不得常驻大面积动态滤镜” |
| `components/vue-bits/components/DomeGallery.vue` | vendor 自 Vue Bits，**3D 穹顶**（WebGL） | `pages/LandingPage.vue` | **REPLACE / 待裁决** | 品牌视觉单点可用，但 WebGL 3D 与“不得常驻 WebGL”“首屏性能不得回退（LCP ≤2.5s）”冲突，需实测后裁决 |

注意：`GrainientBackground` 与 `DomeGallery` 是第三方 vendor 代码，许可证与来源须在替换时保留记录（`backgrounds/LICENSE.vue-bits.md`）。

## 7. 页面局部样式

| 现状 | 新规范 | 判定 |
|---|---|---|
| 76 个 `.vue` 中 **50 个**含硬编码 hex/rgba 字面量（例：`components/agent/AgentChatInput.vue`、`AgentMessageList.vue`、`AssetResultCard.vue`、`message/*.vue`、`RecoveryBanner.vue`） | “不得在 `.vue` 内新增 hex/rgb 字面量（布局尺寸除外）”，用语义 token | **ADAPT（缺口，量级最大）** |
| `styles/signature.css`、`award-page.css`、`code-theme.css`、`admin-theme.css` 等专属样式 | 管理端 G0 高密度、代码块保留等宽 | KEEP（按各自表面契约适配） |
| 旧 `docs/design/` 下的本地侧车文档（`components.md`、`interaction-patterns.md`、`accessibility.md`、`surfaces/*` 等，未被 Git 跟踪、描述的是旧档案馆规范） | 新规范以 `docs/design/ds3/` 为准 | **DEPRECATE**（旧侧车；本轮不删，避免丢失未入库的本地工作，待 VDS-31 归档处理） |

迁移量级参考：**50/76 个 `.vue` 文件**含硬编码颜色；Token 层是全量替换，组件层是局部替换，页面层是逐页任务（VDS-31）。

## 8. JS / 工具链侧的 token 读取点

Token 改名不只是 CSS 的事。以下位置在运行时**按名字读取 CSS 变量**，改名后不会报错、只会静默回退：

| 位置 | 读取的旧 token | 后果 | 判定 |
|---|---|---|---|
| `frontend/src/composables/diagramRenderers.ts:209-222` `readThemeColors()` | `--color-bg-secondary`、`--color-bg-tertiary`、`--color-text-primary`、`--color-primary-500`、`--color-border-default`（7 处 `pick()`） | Mermaid/mxGraph 图表取不到主题色 → 回退到**硬编码浅色**（`#ffffff`/`#333333`/`#9370db`），深色主题下图表配色错误 | **REPLACE**：必须同步改为 `--vs-*`。**已裁决（Q12）**：测试与开发环境读取失败即抛错；生产环境保留安全的主题回退（不抛错，回退到当前主题的安全值） |
| `frontend/e2e/theme-baseline.mjs` | 不读 token，只截图 | 无直接影响 | **KEEP**：VDS-31 的“改前/改后”对照直接复用 `npm run shots:theme`（`--with-web-fonts` 默认关闭远程网页字体，离线可重复） |

补充事实：`readThemeColors()` 读的是 `document.documentElement`，而 `.theme-aurora`/`.theme-pop` 的 class 正是挂在 `<html>` 上，因此当前读取有效；新 token 若改为挂在别的元素上会静默失效。

## 9. 主题色板对照（摘要）

| 角色 | 现行实现 | DS3 候选（浅 / 深） | 判定 |
|---|---|---|---|
| 画布 | `#030712` / `#faf7ff` | `#F7F7FC` / `#0D1020` | REPLACE |
| 表面 | `#0a0f1a` / `#ffffff` | `#FFFFFF` / `#171B2D` | REPLACE |
| 主文字 | `#f8fafc` / `#1e1b4b` | `#17182A` / `#F5F5FC` | REPLACE |
| 强调 | `#2268f5`（蓝） | `#6D28D9`（紫）/ `#C4B5FD` | REPLACE |
| 危险 | `#ef4444` | `#B91C1C` / `#FCA5A5` | REPLACE |

对照表为映射用摘要，**唯一数值源仍是 `DESIGN.md` 根 YAML**；实施时不得反向从本表取色。

## 10. VDS-31 落地状态（2026-11-29）

本节的映射已在 VDS-31 实施，未迁移页面保持旧令牌不变。

| 项 | 状态 | 落地位置 |
|---|---|---|
| 极光令牌唯一来源（Q10） | **已完成** | 令牌从 `global.css` 移入 `design-tokens.css`；生产与 harness 共用 `styles/tokens.css` |
| 派生候选件 `ds3/tokens.css`（Q9） | **已收口** | 该文件降为历史参考并就地注明命名差异；生产语义层是 `vs-tokens.css`，由 `check:vs-tokens` 对 DESIGN.md YAML 校验 |
| `--vs-*` 语义层 | **已完成** | `styles/vs-tokens.css`（`:root` 59 条 + 每套主题 41 条） |
| `readThemeColors()`（§8 第一行） | **已完成** | 改读 `--vs-*`；主题未挂载时返回 null，开发/测试缺令牌抛错，生产回退并只警告一次 |
| 旧令牌（`--color-*` 等） | **保留** | 由 `design-tokens*.css` 继续提供，值未变；页面迁移（VDS-33..36）时逐页替换 |
| `--ant-*`（39 条） | **已删除** | 实测无消费者（未开 cssVar）；真实桥接见 `styles/antd-vs-bridge.css` |
| 字体栈 | **已切换** | Inter 自托管 + Noto Sans SC；`--font-display/--body/--brand` 指向 `--vs-font-sans` |
| G0–G3 / S0–S3 | **已完成** | `styles/vs-materials.css`（参数与 `materials.md` 一致） |

验证入口：`cd frontend && npm run check:vs-tokens`；视觉现场：`npm run dev` 后访问 `/dev/ui-kit`（仅开发环境）。
