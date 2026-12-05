# VDS-36 SpaceMind（Agent 对话）· 交付说明

状态：`DRAFT_FOR_VISUAL_REVIEW`（等待产品负责人视觉验收；未合并、未部署）
分支：`design/vds33-discovery`，基于 `8c2a101`（VDS-33 探索页），含 VDS-34 / VDS-35
日期：2026-12-04

依据：根 `DESIGN.md`（材质 G0–G3、假数据禁令）、`docs/design/ds3/materials.md`、
`surfaces.md`（SpaceMind 行与 VDS-36 光学弧登记）、参考稿 `references/pages/03-spacemind.png`。
`references.md` 对本页的采纳口径：**输入区及素材面板；生成能力以现有接口为准**。

---

## 1. 范围

**做了**

- `frontend/src/pages/AgentChatPage.vue`：页面根令牌桥接、顶部会话条、站内找图工具带、画布静态光学弧、输入区容器。
- `frontend/src/components/agent/AgentChatLayout.vue`：三栏尺寸与浮层行为；右栏改为浮在画布上的玻璃卡。
- `frontend/src/components/agent/LeftSidebar.vue`：会话导航改为 DS3 令牌，去掉品牌循环动效；分组按原始时间戳计算。
- `frontend/src/components/agent/AgentChatInput.vue`：输入区改为「正文在上、工具条在下」的 G2 玻璃卡（参考稿构图），保留附件、拖拽、粘贴、草稿隔离、发送/停止互斥。
- `frontend/src/components/agent/AgentMessageList.vue`：欢迎态、提示卡、打字指示、回到底部按钮统一令牌。
- `frontend/src/components/agent/AgentResourcePanel.vue`：素材面板改为浮动玻璃卡；标题「素材」，图片/链接分段 Tab；保持候选板编辑器常驻挂载以支持 `?board=` / `?task=` 恢复与跨会话草稿保留。
- `frontend/src/components/agent/message/UserMessage.vue`：用户气泡改为 G2 玻璃，去掉霓虹描边与左侧光条。
- `frontend/src/components/agent/message/AssistantMessage.vue`：助手回复不套气泡；生成结果改为 1–4 张结果网格（正文内重复图片不再二次渲染）；补点赞按钮的 `aria-label` 与 `aria-pressed`。
- `frontend/src/components/agent/settings/`（`SettingsModal.vue`、`McpServicePanel.vue`、`McpServerForm.vue`）：已按 DS3 令牌补齐双主题与移动端适配，移除「用户偏好 · 待开发」假入口并改为跳转 `/user/center#preference`。
- `frontend/src/components/agent/` 辅助面板（`AssetBoardEditor`、`BoardProposalPanel`、`RecoveryBanner`、`AgentTodoList`、`SourceCard`、`AssetResultCard`）及工具消息卡片的 JSON 语法色已统一收口至 `--vs-*`。
- `frontend/vds33-mock.ts`：新增 `VDS36_MOCK_CHAT=1` 演示会话（sessions / history / recovery）。
- `frontend/scripts/shots-vds36.mjs`、`check-vds36.mjs`：双主题、平板、移动端截图与交互自检。
- `docs/design/ds3/surfaces.md`：登记本页两处静态光学弧。

**没做**

- 未改流式协议、工具确认、恢复、站内找图与素材板的业务逻辑。
- 未新增「创作工具」「添加图片」等参考稿里没有真实接口支撑的面板区块。
- 未把「生成图片」做成假进度：生成仍由 `generateImages` 工具与确认流驱动。

## 2. 版式契约

| 项 | 桌面 ≥1280 | 1024–1279 | <1024 |
|---|---|---|---|
| 左栏（会话导航） | 264px 实体面，右侧发丝线 | 同左 | 浮层抽屉 `min(280px, 86vw)` + 遮罩 |
| 中栏（对话） | 消息列 900px 居中，输入区 900px 居中 | 同左 | 满宽，消息列左右 12px |
| 右栏（素材） | 364px（含 12px 外距），圆角 24 玻璃卡 | 324px | 浮层 `min(340px, 100vw)` |
| 输入区 | G2 玻璃卡，圆角 24；正文 15/1.6，工具条在下 | 同左 | 圆角 16，附件/发送 44px |
| 生成结果 | 4 列（1 张 320、2 张 260、3 张 220、4 张等分），4:5 裁切，圆角 16 | 同左 | 2 列 |
| 素材面板 | 2 列方形瓦片，圆角 12 | 同左 | 同左 |
| 光学弧 | 对话列上缘与下缘各一处静态弧 | 同左 | 同左 |

## 3. 组件与真实能力对应

| 参考稿元素 | 实现 | 说明 |
|---|---|---|
| 左侧图标栏 | 会话导航侧栏 | 契约要求「会话导航」；图标栏会丢掉会话列表，只保留真实的新对话、历史、设置 |
| 用户消息 + 图片附件 | 文本气泡 + 附件缩略图（受控入口） | 附件按会话与资源双重授权读取，浏览器不接触源站地址 |
| 「生成 4 张图像」 | 真实 `generateImages` 工具结果 | 结果按 1–4 张网格展示；生成前仍需用户确认（既有流程） |
| 结果操作行 | 重新生成 / 复制 / 分享 / 点赞 | 全部是现有动作；没有「扩图」「存素材」等未实现入口 |
| 输入区 | 文本 + 附件 + 发送/停止 | 参考稿的「+ / 图片 / 筛选」三钮收敛为附件与站内找图工具带 |
| 素材面板「参考素材」 | 素材卡：图片 / 链接 | 来自本轮回复的受控图片与链接 |
| 素材面板「创作工具」 | **未实现** | 没有对应接口与工具面板，不画假入口 |
| 「添加图片 / 灵感参考」 | **未实现** | 上传入口在输入区；灵感参考没有真实数据源 |
| 站内找图 | 顶部工具带（团队空间 + 横图 / 蓝紫） | 既有能力原样保留，不塞进输入区 |

## 4. 实测（系统 Chrome，本地 5177，VDS33_MOCK=1 + VDS34_MOCK_LOGIN=1 + VDS36_MOCK_CHAT=1）

| 项 | 紫漾 | 极光 |
|---|---|---|
| 左栏（1440×900） | 264×828 | 同左 |
| 素材面板 | 352×804，圆角 24 | 同左 |
| 输入区 | 764×108，圆角 24；附件/发送 40px | 同左 |
| 用户气泡 | 454×72，圆角 20/20/6/20 | 同左 |
| 生成结果 | 4×166×208，间距 12 | 同左 |
| 素材瓦片 | 4×159×159 | 同左 |
| 平板 1024×768 | 输入区 852 宽，结果仍 4 列 | — |
| 移动 390×844 | 输入区 370×112；附件/发送 44px；结果 2 列 | — |
| 横向溢出（1440 / 1024 / 390） | 0px | 0px |
| 控制台错误 | 无 | 无 |
| 文本对比度（紫漾，最低） | 5.42:1（输入占位符） | 深色令牌按 DESIGN.md 映射，未单独记录 |

交互自检全部通过：

- 会话与结果：用户气泡、助手正文、4 张结果图全部加载；结果操作行 4 个按钮；侧栏分组为「今天」。
- 素材面板：关闭宽 0 → 打开 364 → 标题「素材」、Tab「图片 4 / 链接」、4 张瓦片；链接 Tab 显示空态文案；关闭回到 0。
- 输入区：空时发送禁用；输入后启用；清空后再次禁用；占位符为「描述你的想法，或上传图片作为参考…」；附件按钮可用。
- 键盘：新对话 → 会话条目 → 设置 → 素材开关 → 附件，焦点环均为 2px 实线。
- 空状态：标题、说明、3 条示例提示；发送禁用；素材面板保持关闭。
- 移动端 390：输入区 370 宽，附件/发送 44×44，结果 2 列，无横向溢出；展开历史为 280px 抽屉 + 遮罩，点遮罩收起。

## 5. 与参考稿的有意差异

| # | 差异 | 原因 |
|---|---|---|
| 1 | 保留站点全局页头，页面不是整屏无边框 | `fullScreen` 只放宽内容宽度，页头属于外壳；本页不单独拆壳 |
| 2 | 左栏是会话语义的历史列表，不是纯图标栏 | 契约必保「会话导航」；图标栏没有会话入口 |
| 3 | 输入区只有附件 + 发送，没有「+ / 图片 / 筛选」三钮 | 筛选对应站内找图，已作为独立工具带保留；不重复造入口 |
| 4 | 素材面板是「图片 / 链接」，没有「创作工具 / 添加图片 / 灵感参考」 | 无对应接口与数据源，画上去就是假入口（DESIGN.md MUST NOT） |
| 5 | 结果操作是重新生成 / 复制 / 分享 / 点赞 | 参考稿的扩图、存素材没有真实动作 |
| 6 | 生成结果是真实工具产物，1–4 张自适应网格 | 生成能力以现有接口为准（references.md） |
| 7 | 光学弧只保留两处静态弧，位置避开侧栏与面板 | surfaces.md VDS-36 登记；不做整屏动态背景 |

## 6. Mock 说明

- `VDS33_MOCK=1`：图片列表、详情、标签、行为上报走确定性数据。
- `VDS34_MOCK_LOGIN=1`：登录态 mock，本页侧栏与素材面板需要登录态。
- `VDS36_MOCK_CHAT=1`：只在这一个开关打开时接管 `/api/agent/sessions`、`/api/agent/history/*`、`/api/agent/recovery/*`，给出一段固定会话（用户提问 + 4 张结果）。默认关闭，正常开发仍打真实接口。
- 演示图片来自 `.vds33-images/`（不进版本库），与探索页共用。
- 仅开发环境生效，生产构建不含 mock 代码路径。

## 7. 验证

| 项 | 结果 |
|---|---|
| `npx vue-tsc --build` | 通过 |
| `npx eslint`（改动文件与脚本） | 通过 |
| `npx vitest run` | 39 文件 / 275 用例通过 |
| `npm run build` | 通过 |
| 浏览器实拍 | `evidence/vds36/`：桌面双主题、空状态、平板、390 移动端、参考稿对照 |
| 交互自检 | 全部通过，控制台 0 错误 |

## 8. 本地预览

```bash
cd frontend
VDS33_MOCK=1 VDS34_MOCK_LOGIN=1 VDS36_MOCK_CHAT=1 npm run dev -- --port 5177
# 演示会话：浏览器 localStorage 写入 agent_current_thread_id=vds36-demo 后打开 /agent
```

截图与度量：

```bash
node scripts/shots-vds36.mjs     # BASE_URL=http://localhost:5177
node scripts/check-vds36.mjs
```
