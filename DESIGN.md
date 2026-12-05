---
version: alpha
name: VisionSpace
description: Design System 3.0 — Luminous Minimalism / 光感极简主义. Candidate implementation baseline, pending browser and product sign-off.
colors:
  primary: '#6D28D9'
  on-primary: '#FFFFFF'
  light:
    canvas: '#F7F7FC'
    surface: '#FFFFFF'
    raised: '#EFEDF8'
    ink: '#17182A'
    muted: '#555A70'
    placeholder: '#646980'
    rule: '#DAD9E7'
    control-border: '#85869B'
    accent: '#6D28D9'
    accent-hover: '#5B21B6'
    accent-pressed: '#4C1D95'
    accent-soft: '#EDE5FF'
    on-accent: '#FFFFFF'
    focus: '#6D28D9'
    success: '#047857'
    warning: '#92400E'
    danger: '#B91C1C'
    info: '#1D4ED8'
  dark:
    canvas: '#0D1020'
    surface: '#171B2D'
    raised: '#242840'
    ink: '#F5F5FC'
    muted: '#BEC3D8'
    placeholder: '#A7AEC6'
    rule: '#363B55'
    control-border: '#747C9A'
    accent: '#C4B5FD'
    accent-hover: '#DDD6FE'
    accent-pressed: '#A78BFA'
    accent-soft: '#352653'
    on-accent: '#1D103D'
    focus: '#C4B5FD'
    success: '#6EE7B7'
    warning: '#FCD34D'
    danger: '#FCA5A5'
    info: '#93C5FD'
typography:
  hero:
    fontFamily: Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif
    fontSize: 44px
    fontWeight: 600
    lineHeight: 56px
  hero-mobile:
    fontFamily: Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif
    fontSize: 32px
    fontWeight: 600
    lineHeight: 40px
  page-title:
    fontFamily: Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
  section-title:
    fontFamily: Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
  title:
    fontFamily: Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  body:
    fontFamily: Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
  body-large:
    fontFamily: Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  control:
    fontFamily: Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  caption:
    fontFamily: Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
  code:
    fontFamily: ui-monospace, "JetBrains Mono", Consolas, monospace
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
rounded:
  none: 0px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  brand: 32px
  pill: 999px
spacing:
  space-4: 4px
  space-8: 8px
  space-12: 12px
  space-16: 16px
  space-20: 20px
  space-24: 24px
  space-32: 32px
  space-40: 40px
  space-48: 48px
  space-64: 64px
  space-80: 80px
components:
  button-primary-light:
    backgroundColor: '{colors.light.accent}'
    textColor: '{colors.light.on-accent}'
    rounded: '{rounded.md}'
    typography: '{typography.control}'
    height: 40px
  button-secondary-light:
    backgroundColor: '{colors.light.raised}'
    textColor: '{colors.light.ink}'
    rounded: '{rounded.md}'
    typography: '{typography.control}'
    height: 40px
  input-light:
    backgroundColor: '{colors.light.surface}'
    textColor: '{colors.light.ink}'
    rounded: '{rounded.md}'
    typography: '{typography.body}'
    height: 44px
  search-light:
    backgroundColor: '{colors.light.surface}'
    textColor: '{colors.light.ink}'
    rounded: '{rounded.pill}'
    typography: '{typography.body}'
    height: 48px
  chip-selected-light:
    backgroundColor: '{colors.light.accent-soft}'
    textColor: '{colors.light.accent}'
    rounded: '{rounded.pill}'
    typography: '{typography.control}'
    height: 32px
  menu-light:
    backgroundColor: '{colors.light.surface}'
    textColor: '{colors.light.ink}'
    rounded: '{rounded.lg}'
    typography: '{typography.body}'
  header-light:
    backgroundColor: '{colors.light.surface}'
    textColor: '{colors.light.ink}'
    rounded: '{rounded.pill}'
    typography: '{typography.control}'
    height: 60px
  composer-light:
    backgroundColor: '{colors.light.surface}'
    textColor: '{colors.light.ink}'
    rounded: '{rounded.xl}'
    typography: '{typography.body}'
  dialog-light:
    backgroundColor: '{colors.light.surface}'
    textColor: '{colors.light.ink}'
    rounded: '{rounded.xl}'
    typography: '{typography.body}'
  image-card-light:
    backgroundColor: '{colors.light.surface}'
    textColor: '{colors.light.ink}'
    rounded: '{rounded.md}'
    typography: '{typography.caption}'
  button-primary-dark:
    backgroundColor: '{colors.dark.accent}'
    textColor: '{colors.dark.on-accent}'
    rounded: '{rounded.md}'
    typography: '{typography.control}'
    height: 40px
  button-secondary-dark:
    backgroundColor: '{colors.dark.raised}'
    textColor: '{colors.dark.ink}'
    rounded: '{rounded.md}'
    typography: '{typography.control}'
    height: 40px
  input-dark:
    backgroundColor: '{colors.dark.surface}'
    textColor: '{colors.dark.ink}'
    rounded: '{rounded.md}'
    typography: '{typography.body}'
    height: 44px
  search-dark:
    backgroundColor: '{colors.dark.surface}'
    textColor: '{colors.dark.ink}'
    rounded: '{rounded.pill}'
    typography: '{typography.body}'
    height: 48px
  chip-selected-dark:
    backgroundColor: '{colors.dark.accent-soft}'
    textColor: '{colors.dark.accent}'
    rounded: '{rounded.pill}'
    typography: '{typography.control}'
    height: 32px
  menu-dark:
    backgroundColor: '{colors.dark.surface}'
    textColor: '{colors.dark.ink}'
    rounded: '{rounded.lg}'
    typography: '{typography.body}'
  header-dark:
    backgroundColor: '{colors.dark.surface}'
    textColor: '{colors.dark.ink}'
    rounded: '{rounded.pill}'
    typography: '{typography.control}'
    height: 60px
  composer-dark:
    backgroundColor: '{colors.dark.surface}'
    textColor: '{colors.dark.ink}'
    rounded: '{rounded.xl}'
    typography: '{typography.body}'
  dialog-dark:
    backgroundColor: '{colors.dark.surface}'
    textColor: '{colors.dark.ink}'
    rounded: '{rounded.xl}'
    typography: '{typography.body}'
  image-card-dark:
    backgroundColor: '{colors.dark.surface}'
    textColor: '{colors.dark.ink}'
    rounded: '{rounded.md}'
    typography: '{typography.caption}'
---

# VisionSpace Design System 3.0

状态：`CANDIDATE_BASELINE`（方向与核心页面概念稿已获产品负责人认可；参数、真实交互、响应式与正式品牌资产仍待验证）。2026-11-29。`version: alpha` 表示 DESIGN.md 格式版本，不是产品版本。

Gate A 裁决已冻结（2026-11-29，详见 [VDS-30 验证报告](docs/design/ds3/VDS-30-verification-report.md)）：G3 的文字承载规则、Inter 引入方式（自托管优先）、移动端底部导航（归 VDS-32）、以及本文件作为唯一根规范的治理方式均已定案。冻结的是**规则与方向**，具体实现参数在 VDS-31 落地时按本文件与 materials.md 校验。

## Overview

**Luminous Minimalism（光感极简主义）**：Cosmos-inspired layout × Liquid Glass × Frosted Glass × Creative Technology。内容优先，现代无衬线，柔和圆角，克制光影。品牌来自图像、材质和比例，不来自巨型标题、双语眉标、目录编号或重复解释。沿用现有业务能力、权限和术语，不把概念稿中的功能当成需求。

三种表面共享语义 Token、交互和导航；Brand（首页、认证）允许一处品牌级艺术表现，Discovery（探索、详情）优先内容，Workspace（空间、SpaceMind、用户中心、管理端）优先效率。管理端可延续独立高密度样式；小程序仅继承语义原则，不直接移植 Web 特效。

裁决顺序：真实功能/安全/无障碍契约 > 本文件 MUST > 对应页面参考及场景规则 > 普通建议。生成图仅作为视觉参考，不能覆盖真实接口。根 YAML 是本候选的唯一数值源；`docs/design/ds3/materials.md` 补充材质和阴影；`docs/design/ds3/surfaces.md` 定义页面；`docs/design/ds3/visual-acceptance.md` 定义验收；`docs/design/ds3/references.md` 记录图稿来源和排除项。禁止将旧档案馆规范作为新视觉规则并行使用。旧实现不等于已迁移。

## Colors

紫漾 = light；极光 = dark。`colors.light` / `colors.dark` 使用相同角色。默认 primary 为浅色兼容入口，实际 UI 必须使用主题语义映射。画布接近中性，紫色为唯一常规交互强调色；青、蓝、粉允许出现在品牌艺术或功能状态，不新增第二套主按钮色。作品不得统一染紫、滤镜化或变暗；深浅主题保持作品内容与裁切一致。品牌艺术渐变不等于文本背景色。

`rule` 仅装饰分割；`control-border` 用于必要的可辨识控件边界；`focus` 用于 2px 外轮廓。普通文本目标 ≥4.5:1，大文本 ≥3:1，必要非文本信息 ≥3:1。玻璃必须在合成后（含最差底图）验证；失败即增大填充不透明度或回退 G0。禁用态不能用来呈现仍需阅读的唯一信息。状态同时使用文字/图标，不能只靠色相。

## Typography

YAML 中的字体是候选栈，中文无衬线优先保证可用回退。Inter 优先用于拉丁字符，Noto Sans SC 或系统中文字体承载中文；不得默认下载额外大字体包，先检查现有资产及许可。Inter 采用**自托管 WOFF2**（不新增运行时 Google Fonts 依赖），落地前须核对许可证、资产体积、缓存策略与真实渲染。中文无衬线体系与 JetBrains Mono 保留。400/500/600 为常规字重，700 仅有限品牌场景。主标题桌面 44/56、移动 32/40 是上限方向，不是每页必需。普通页标题 24/32，区块 18/26，正文 14/22，长正文 16/24，功能辅助信息 ≥12px。工作台优先 14–16px，数据表按实际密度控制。禁止大衬线或等宽眉标；等宽仅代码和真实技术标识，统计数字用 tabular-nums。不要以 typography 规则强制每个页面出现标题。页面标题可视觉隐藏但保留可访问主标题与 document.title。

## Layout

4px 基础间距，12–24px 常见内容间距。桌面左右边距 24–40px，平板 16–24px，移动 12–16px；阅读/认证可限制宽度，图库不强行缩进到窄列。全局导航使用统一组件：品牌左、探索/空间/SpaceMind 中、用户操作右；首页链接通过品牌入口，创作等附加入口仅在已有功能和产品授权下显示。登录态与匿名态明确区分，导航只显示真实可用入口。默认高度 60px，悬浮外边距 12–24px；Workspace 可贴顶保持同一组件语义，不叠加第二套全局导航。局部侧栏只负责当前空间或会话，不复制整个导航。

探索桌面第一行作品目标 y ≤ 240px（1440×900，含导航），紧凑搜索 + 筛选直接进入内容，不设大 Hero；空间优先工具栏与资源。图片瀑布流保持原始比例，预留尺寸避免布局跳动。响应式候选：320–479 单/双列按最小卡宽，480–767 两列，768–1023 三列，1024–1439 四列，≥1440 四至六列；卡片最小宽 140px（320px 必要时单列）。桌面侧栏 224px，可折叠至 64px；<1024 改抽屉或按需隐藏；<768 使用移动底部导航（探索、空间、SpaceMind、我的，首页通过品牌返回）或现有等价路由。移动端保留安全区、软键盘和输入区可视空间，禁止横向裁切掩盖溢出。

## Elevation & Depth

G0 实体、G1 轻玻璃、G2 毛玻璃、G3 液态玻璃。具体 CSS 见 [materials.md](docs/design/ds3/materials.md)。工作台主体与图片流 G0；导航/搜索 G1；菜单、弹窗、输入区 G2；G3 限品牌主视觉、装饰性光学表面或单个关键交互，每个可视区域通常最多一处。**G3 不得未经验证直接承载文字**：普通文字须 ≥4.5:1，大字号文字须 ≥3:1，必要非文本控件须满足适用的 3:1；任一不满足时，改用局部实体底色、遮罩，或回退 G0/G2。不得叠套 blur，不对作品施加玻璃滤镜；玻璃不是通过整屏低对比度与紫色背景模拟。暗色阴影主要用于层叠，不用霓虹光晕代替边界。

## Shapes

圆角：4px 小状态件；8px 紧凑控件；12px 常规按钮/输入/图片；16px 菜单/卡片；24px 对话输入与浮层；32px 品牌大面板；999px 仅搜索、chip、开关及胶囊导航等适当场合。图片保持保真，查看原图时可为 0px。交互边界与装饰边界分离；触摸目标建议 ≥44×44 CSS px，桌面最低 24×24（WCAG 适用例外按标准）。

## Motion & Micro-interaction

候选时长：hover 120ms，pressed 80ms，focus 150ms，状态 200ms，浮层进入 200ms/退出 150ms。ease-out，避免跳动和布局移动；默认只动 opacity/transform 等低成本属性，focus 立即可识别。品牌艺术默认静态；不做长时间自动循环。`prefers-reduced-motion` 下关闭位移、循环和背景动效，保留必要状态反馈。不得为玻璃常驻 WebGL 或大面积动态滤镜；先验证性能。多级菜单若实际存在，再考虑安全三角区，键盘和触屏路径必须等效。

## Voice & Content Strategy

用户不是来看页面说明书。每条文字必须帮助识别、理解、决策或操作。导航已表达位置时，不再重复大标题或英文翻译；空间名称/作品名称/真实会话名可显示。首页最多一条短品牌主张及必要副句；探索不写“视觉发现”等解释性标题；SpaceMind 活跃会话不写产品介绍。空态仅写原因和下一步，错误写发生什么及恢复方式，保留用户输入；按钮用动词+对象，术语遵从项目 CONTEXT.md。禁止 ISSUE、ARCHIVE ID、PRODUCT MODES 等纯装饰文字，真实必要 ID 仅在详情/诊断使用。公开图库、个人/团队空间、长期偏好、资源隔离、已核实事实/模型解释等术语保持准确。AI 结果注明来源与不确定性，不展示内部推理；停止/失败保留已输出内容。

## Components

组件 YAML 给出实体 fallback 与主要几何；玻璃采用 materials.md，不从图片猜 CSS。具体规则及页面映射见 [surfaces.md](docs/design/ds3/surfaces.md)。所有组件必须有适用的 default/hover/pressed/focus-visible/disabled；选择类有 selected，异步类有 loading/error/retry，成功反馈仅在真实成功后显示。

| 组件 | 规则 |
|---|---|
| GlobalHeader | 单导航；G1；清晰当前项、登录/用户入口、主题切换；移动菜单有键盘和焦点归还 |
| Button / IconButton | 主色实体按钮、次级中性色、危险红色语义；常规 40px，触摸 44px；图标按钮有 accessible name |
| Search / Input | 搜索 G1，表单 G0/G1；输入有 label、placeholder 不替代标签，清除/提交可键盘操作 |
| Chip / Tabs / Select | 选中可辨识，允许换行或可控水平滚动；不可只靠颜色；不要到处堆胶囊 |
| Checkbox / Radio / Switch | 原生语义或等效 ARIA，禁用和加载不可重复触发；切换即时反馈 |
| ImageCard / Gallery | 12px、无常驻外卡壳，图片不模糊；hover/focus 显示操作，触屏显式入口；失败有重试、alt 与稳定占位 |
| Viewer | 图片优先、保真、可缩放/返回、可访问前后浏览；操作浮层 G2；保留浏览上下文 |
| Popover / Menu / Tooltip | G2 或高不透明度 G0；Esc/外点关闭、定位避碰，焦点合理归还；tooltip 非唯一信息载体 |
| Dialog / Drawer | G2 或 G0；标题说明目的、表单/确认语义、焦点约束；移动全屏或底部面板按任务 |
| Sidebar / Toolbar | G0/G1，局部导航不重复，批量操作仅选中后出现；权限不足有准确反馈 |
| Upload / Feedback | 真实进度、取消/失败/重试；上传中不重复提交；toast 不承载唯一重要信息 |
| Skeleton / Empty / Error | 保留原尺寸；无假作品或假统计；慢请求明确状态，重试与取消按真实能力 |
| SpaceMind Composer / Messages | G2 输入区、G0 对话正文；附件移除、发送/停止互斥、流式与失败可见；结果可回到空间但遵循权限 |
| Admin / Table | G0，高密度、可排序筛选及键盘操作；不添加品牌背景和大标题 |

## Do's and Don'ts

MUST：先读产品/权限契约、根规范与相应参考图；用真实内容及能力；按主题映射 Token；通过双主题、320–1920 关键视口、键盘、对比度、错误/加载检查；逐页实际浏览器截图与参考对照；设计差异单列理由，不擅自增加功能。优先现有 Vue/组件/图标能力，不为换肤引入新 UI 框架。

MUST NOT：巨型衬线标题、重复页面名、无意义英文眉标/档案编号、解释显而易见的功能、无意义卡片嵌套、全站玻璃、全屏发光、统一紫色滤镜、伪造会员/用户/数量/评分、凭生成稿新增第三方登录/AI能力/团队项目、修改业务授权或绕开安全门禁。禁止自动合并、部署或增加常驻 CI。候选基线已由产品负责人确认（VDS-31 视觉基础、VDS-32 应用外壳），正式页面迁移按 `docs/design/ds3/visual-acceptance.md` 的 Gate B 逐页进行：一次一页，不提前迁移其余页面，不重建 Playground。
