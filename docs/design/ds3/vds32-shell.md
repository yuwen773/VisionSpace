# VDS-32 全局导航与响应式应用外壳 · 交付说明

状态：`DRAFT_FOR_VISUAL_REVIEW`（等待产品负责人真实视觉验收；未合并、未部署）
分支：`design/vds32-global-nav`，基于 `origin/main@6ddcee4`（PR #206 合并后）
日期：2026-11-29

依据：根 `DESIGN.md`（Layout / Elevation & Depth / Motion / Components 的 GlobalHeader 规则）、
`docs/design/ds3/materials.md`、`surfaces.md`、`references/`（页面概念稿与组件稿）。
本次只做**外壳**，不迁移任何页面的内容与信息架构。

---

## 1. 范围

**做了**

- `frontend/src/components/GlobalHeader.vue`：重写为 DS3 单导航（品牌 / 探索·空间·SpaceMind / 操作区）。
- `frontend/src/components/layout/GlobalBottomNav.vue`：新增移动端底部导航（<768px）。
- `frontend/src/layout/BasicLayout.vue`：外壳尺寸契约、移动端安全区、移除旧的全屏光晕层。
- `frontend/src/pages/LandingPage.vue`：两处写死的 `72px` 改为读外壳变量（值不变）。

**没做**

- 未迁移 Landing / Explore / PictureDetail / 空间 / SpaceMind / 用户中心的版式与文案；它们仍是旧版式。
- 未改业务接口、权限、数据隔离；未新增功能（没有全局搜索、没有新入口）。
- 未替换 Logo 资产；未重建 Playground；未新增常驻 CI 门禁。

## 2. 组件契约

### GlobalHeader

| 项 | 规则 |
|---|---|
| 结构 | 品牌左（Logo + 字标 → `/`）；中间 探索 / 空间（下拉）/ SpaceMind；右侧 创建图片、主题切换、用户或登录、移动端抽屉入口 |
| 材质 | G1 轻玻璃（`vs-glass vs-glass-g1`）+ S1 阴影 + 顶部 1px 高光；条内不叠第二层玻璃 |
| 几何 | 桌面条高 60px、圆角 16px、上外边距 12px、左右 24px；<768 条高 56px、上 8px、左右 12px |
| 当前项 | `--vs-accent-soft` 底 + `--vs-accent` 文字，并带 `aria-current="page"` |
| 空间下拉 | antd Dropdown + G2 菜单；Enter/点击打开，**Esc 关闭且焦点留在触发按钮**（实测） |
| 登录态 | 头像按钮 → 下拉身份卡 + 我的空间 / 用户中心 /（管理员）后台管理 /（处置员）内容处置 / 退出登录 |
| 匿名态 | 登录（文字按钮）+ 注册（主色按钮）；移动端为登录图标 |
| 移动端 | 主导航与创建并入抽屉（次级入口）；抽屉关闭后焦点归还触发按钮 |

导航只列**真实可用**的路由：团队空间来自既有的 `listMyTeamSpaceUsingPost`，无权限的入口不渲染。

### GlobalBottomNav

| 项 | 规则 |
|---|---|
| 出现条件 | `< 768px`；桌面不渲染（`display: none`） |
| 结构 | 探索 / 空间 / SpaceMind / 我的，四项等宽 |
| 材质 | G2 毛玻璃 + S2 阴影 + 顶部高光；浮在内容之上，不贴底 |
| 几何 | 高 60px，左右 12px，底部 `12px + env(safe-area-inset-bottom)`，圆角 16px |
| 点击区 | 每项实测 89×50 px（≥44×44） |
| 未登录 | "空间"与"我的"指向登录页，不显示不可达的入口 |
| 当前项 | accent-soft 胶囊 + `aria-current="page"` |

## 3. 外壳尺寸契约

`#basicLayout` 上定义，页面与固定元素只读变量、不写死像素：

| 变量 | 桌面 | <768 |
|---|---|---|
| `--shell-header-bar-height` | 60px | 56px |
| `--shell-header-gap` | 12px | 8px |
| `--shell-header-inset` | 24px | 12px |
| `--shell-header-offset` | `calc(60px + 12px)` = 72px | 64px |
| `--shell-bottom-nav-space` | 0 | `84px + safe-area` |

`--shell-header-offset` 是吸顶导航实际占用的高度。LandingPage 的进度线（`position: fixed`）
与 Hero 的 `100svh` 计算都改读它，因此桌面端仍是 72px，页面观感不变。

## 4. 材质与动效

- 导航 G1、下拉与抽屉 G2、底部导航 G2；外壳不使用 G3（G3 留给品牌艺术与单个重点交互）。
- 移除了旧页头的 canvas 粒子、三个极光光晕球、旋转光环、浮动光点，以及 `BasicLayout` 的全屏动画光晕层
  ——它们是 DESIGN.md 明确禁止的"全屏发光 / 大面积动态滤镜 / 长循环动效"，也会在低端设备上持续耗电。
- 交互只过渡颜色、背景与阴影（hover 120ms / 状态 200ms）；`prefers-reduced-motion` 下关闭按压位移与页面切换位移。

## 5. 实测（系统 Chrome，本地 5175）

| 项 | 紫漾 | 极光 |
|---|---|---|
| 桌面条高 / 圆角 | 60px / 16px | 60px / 16px |
| 吸顶占用高度 | 72px | 72px |
| 导航常态文字对比度（对实际条内采样底） | 6.0:1 | 8.0:1 |
| 当前项文字 / 胶囊底 | 6.26 / 5.84:1 | 7.59 / 7.32:1 |
| 焦点环 | `solid 2px`，offset 2px，`#6D28D9` | `solid 2px`，`#C4B5FD` |
| 空间下拉键盘 | Enter 开 / Esc 关 / 焦点留触发按钮 | 同左 |
| 移动端条高 / 占用 | 56px / 64px | 56px / 64px |
| 底部导航 | 60px，四项 89×50 | 同左 |
| 抽屉 Esc + 焦点归还 | 关 + 归还触发按钮 | 关 + 归还触发按钮 |
| 横向溢出（320 / 390 / 768 / 1440） | 0px | 0px |
| 控制台错误 | 无 | 无 |

截图：`docs/design/ds3/evidence/vds32/`（桌面双主题 Landing/Explore/空间下拉、768 平板边界、
390/320 移动端、移动抽屉、SpaceMind 全屏路由）。

## 6. 有意的可见变化（需在视觉验收中确认）

| # | 变化 | 原因 |
|---|---|---|
| 1 | 页头不再是 72px 高的粒子+极光装饰条，改为 60px 悬浮 G1 玻璃条（占位仍是 72px） | DESIGN.md：单导航、G1、无全屏发光 |
| 2 | 导航项由 antd Menu 改为原生链接 + 胶囊选中态 | 选中态可辨、键盘原生、不依赖 antd 菜单皮肤 |
| 3 | 主题切换由滑动开关改为日/月图标按钮 | 减少装饰；语义不变（class + `data-theme` + `localStorage`） |
| 4 | 用户区域由"头像+昵称+角色+箭头"改为头像按钮 + 下拉身份卡 | 页头信息密度收敛；身份与角色移到下拉里 |
| 5 | 移动端新增底部导航；顶部抽屉保留次级入口（创建、团队空间、账户、退出） | DESIGN.md：<768 使用底部导航 |
| 6 | 外壳不再渲染全屏渐变光晕与 30s 循环动画 | 禁止全屏发光与常驻动效；页面自有背景组件（含 `EditorialAtmosphere` 等）原样保留 |
| 7 | 页面切换位移由 20px 收到 8px | 减少跳动 |
| 8 | 外壳底色由旧 `--color-bg-primary` 改为 `--vs-canvas` | DS3 语义画布：紫漾 `#faf7ff → #f7f7fc`，极光 `#030712 → #0d1020`。页面自带的背景组件不受影响 |

## 7. 验证

| 项 | 结果 |
|---|---|
| `npm run type-check` | 通过 |
| `npm run build` | 通过 |
| `npx vitest run` | 39 文件 / 275 用例通过 |
| `npx eslint`（改动文件） | 通过 |
| 浏览器实拍 | 14 张，双主题 × 桌面/平板/移动，控制台无错误 |

## 8. 本地预览

```bash
cd frontend && npm run dev        # 5173 被占用时自动换端口
```

- 桌面：`/`、`/explore`、`/agent`
- 移动端：DevTools 切到 390×844，或直接缩窗口到 <768 看底部导航
- 主题：页头右侧图标按钮；`/user/login` 与 `/user/register` 是布局外页面，没有页头与底部导航

## 9. 边界

- 未迁移页面内容；旧页面的编辑式排版（大标题、英文眉标、编号）仍会出现在 Landing/Explore 等页面，
  属 VDS-33..36 范围，本次不处理。
- 底部导航在 SpaceMind 全屏路由下同样显示，页面内部输入区被抬到导航之上（已实拍确认不遮挡）。
- 不自动合并、不部署、不进入 VDS-33，等待真实视觉验收。
