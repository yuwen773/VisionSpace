# VDS-31 兼容与遗留问题清单

VDS-31 只做共享基础设施。为了让未迁移的页面**继续正常工作**，保留了一批过渡层；
同时有几处**有意的可见变化**需要产品负责人在视觉验收时确认。两类分开列。

---

## A. 有意的可见变化（需要在视觉验收中确认）

| # | 变化 | 影响面 | 原因 |
|---|---|---|---|
| A1 | 旧编辑式衬线标题改为无衬线 | 探索 / 首页 / 作品详情 / 用户中心 / 管理端 / 认证页的标题字形 | Gate A 裁决不再加载 Noto Serif SC，`--*-serif` 变量已指向 `--vs-font-sans`；否则会回退到系统宋体 |
| A2 | 全站正文字体由 Nunito/Fredoka 改为 Inter → Noto Sans SC | 所有文本 | DESIGN.md 的候选字体栈；拉丁字符走自托管 Inter |
| A3 | 品牌字位置（页头/页脚/认证页 Logo 旁）由 KaushanScript 手写体改为无衬线 | 3 处 | `--font-brand` 作为兼容名指向 `--vs-font-sans`；Logo 本身未定稿，未改动任何图形资产 |
| A4 | antd 主按钮由渐变改为实体强调色；按钮几何统一为 40px / 12px 圆角 / 14px 500 | 所有 antd 按钮 | DESIGN.md「主色实体按钮」；此前极光是蓝紫渐变、紫漾是紫粉渐变，两套主题各写一套 |
| A5 | antd 复选框 / 开关 / 选中项由默认蓝改为强调色 | 表单与菜单 | 同上，两套主题共用一份语义 |
| A6 | 深色主题下 Modal / Drawer / Dropdown / Select / Message 由 antd 默认的白色表面改为 `--vs-surface` | 所有浮层 | 此前深色主题里白色浮层是明显缺陷；现按语义令牌取色 |

如果 A1–A6 中任何一项在真实页面上不可接受，回退方式都是"改一个令牌/一行映射"，
不涉及结构改动：A1 改 5 个 `--*-serif` 定义；A2/A3 改 `--font-*` 的指向；A4–A6 改桥接层取值。

## B. 过渡层（不影响现状，等页面迁移时收口）

| # | 遗留 | 现状 | 收口时机 |
|---|---|---|---|
| B1 | 旧的 `--color-*` / `--text-*` / `--bg-*` / `--border-*` 原语仍在 | 未迁移页面照旧引用，值未变 | VDS-33..36 逐页替换为 `--vs-*` |
| B2 | 同一角色两套命名（如 `--text-primary` 与 `--color-text-primary`） | 两套都在提供，语义重叠 | 页面迁移时按页面收敛，不做无意义批量改名 |
| B3 | 紫漾主题的 `--text-*` 命名空间同时装颜色（`--text-primary`）与字号（`--text-xs`） | 保持原样 | 页面迁移时拆分 |
| B4 | `signature.css` 的 token parity 段仍把 `--font-display/--font-body` 接到 `--vs-font-sans` | 值单一来源，但多了一层转接 | 页面迁移完成后删除该段 |
| B5 | 管理端另有 `--admin-*` 局部调色板 | 管理端允许独立高密度样式，暂不动 | 管理端迁移时按需接 `--vs-*` |
| B6 | `EditorialAtmosphere` / `GrainientBackground` / `DomeGallery` 仍是页面背景 | 原样保留，未被删除 | 页面迁移时按新视觉替换，届时再删 |
| B7 | 页面内联的卡片、筛选、空态实现尚未改用 `Vs*` 组件 | 组件已就绪但未接入业务页面 | VDS-33..36 |
| B8 | 图表配色改读 `--vs-*`，但 ECharts 轴标签字体仍是字面量 | 已改为 Inter 优先的字面量（ECharts 不读 CSS 变量） | 图表组件统一时改为读计算样式 |
| B9 | antd 的 Table / Pagination / Tabs 未接入桥接 | 仍是 antd 默认色 | 管理端与列表页迁移时按需补 |

## C. 已删除的内容（如需可回滚）

| # | 删除项 | 说明 |
|---|---|---|
| C1 | `antd-theme.css` / `antd-theme-ziyan.css` 顶部的 39 条 `--ant-*` | 实测无消费者（未开 cssVar），删除不影响任何渲染 |
| C2 | 三处 `KaushanScript` `@font-face` + `assets/font/KaushanScript-Regular.otf`（89 KB） | 字体已不再使用；资产仍在 Git 历史里 |
| C3 | `award-page.css` 与 `PictureDetailPage.vue` 里的 Google Fonts `@import` | 会产生第二次字体请求；字体改由 `index.html` 单条 `<link>` 提供 |
| C4 | `design-tokens.css` 里的 `--color-nebula-*`（4 条） | 全仓无引用；旧副本独有的 4 条随 Q10 去重一并去掉 |

## D. 已知风险与观察项

1. **紫漾 G1 的最差对比度余量不大**（4.87:1，阈值 4.5）。若真实页面出现更亮的高频底图，
   按规则提升不透明度或回退 G0；不要靠"应该没问题"放过。
2. **Noto Sans SC 仍走 Google Fonts**，中文按 unicode-range 拆成多个子集请求（实测 15 个）。
   属于既有行为，本次未改；若要彻底去掉运行时依赖，需要另一个里程碑评估自托管子集化。
3. **`prefers-color-scheme` 与 FOUC**：`initTheme()` 仍在 `app.mount()` 之前执行，语义未变；
   本次没有引入新的首屏脚本或阻塞资源。
4. **`/dev/ui-kit` 只在开发环境注册**，生产构建已验证不含该页面；但它依赖 dev server，
   不要把它当成长期的设计文档站点（正式文档在 `docs/design/ds3/`）。
5. **antd 的 `!important` 覆盖**：桥接层为压过运行时注入的样式使用了 `!important`，
   数量受控且有注释。若后续引入 `ConfigProvider + cssVar`，这些覆盖应整段删除而不是叠加。
