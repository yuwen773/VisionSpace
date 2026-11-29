# DS3 令牌与组件使用指南（VDS-31 起生效）

面向写页面的人。规则来源：根 `DESIGN.md`、`docs/design/ds3/materials.md`。
本文只说"怎么写"，不重新定义规范。

---

## 1. 三条硬规则

1. **只用 `--vs-*`**。页面与组件不写十六进制、不引用 `--color-*` 原语；`--color-*` 是
   未迁移页面的过渡层，不是可继续扩张的接口。
2. **两套主题都要成立**。新增样式必须同时在 `theme-pop` 与 `theme-aurora` 下截图确认；
   不允许"先做浅色，深色以后再说"。
3. **玻璃不是装饰**。G0–G3 有明确用途，G3 不得未经验证承载文字。

## 2. 常用令牌速查

| 用途 | 令牌 |
|---|---|
| 页面底色 / 卡片表面 / 提升面 | `--vs-canvas` / `--vs-surface` / `--vs-raised` |
| 正文 / 次要 / 占位 / 禁用 / 反白 | `--vs-ink` / `--vs-ink-muted` / `--vs-ink-placeholder` / `--vs-ink-disabled` / `--vs-ink-on-accent` |
| 装饰分割线 | `--vs-rule`（不承担控件轮廓职责） |
| 控件可辨识边界 | `--vs-control-border` |
| 强调 / hover / pressed / 浅底 | `--vs-accent` / `--vs-accent-hover` / `--vs-accent-pressed` / `--vs-accent-soft` |
| 焦点 | `--vs-focus`（2px 外轮廓，见 `.vs-focus-ring`） |
| 状态 | `--vs-success` / `--vs-warning` / `--vs-danger` / `--vs-info` |
| 阴影 | `--vs-shadow-s0` … `--vs-shadow-s3` |
| 圆角 | `--vs-radius-none/xs/sm/md/lg/xl/brand/pill` |
| 间距 | `--vs-space-4` … `--vs-space-80` |
| 字阶 | `--vs-text-*` + `--vs-leading-*`（hero / page-title / section-title / title / body-large / body / control / caption） |
| 字体 | `--vs-font-sans` / `--vs-font-mono` |
| 动效 | `--vs-duration-hover/pressed/focus/state` + `--vs-ease-out` |

状态色的浅色底不要新建令牌，用 `color-mix(in srgb, var(--vs-danger) 12%, transparent)`；
这样两套主题自动跟随。

## 3. 材质

```html
<div class="vs-glass vs-glass-g1 vs-shadow-1" style="border-radius: var(--vs-radius-lg)">
  <p>导航/工具条一类的轻玻璃</p>
</div>
```

或者用组件：

```vue
<VsGlassSurface level="g2" :shadow="2" radius="lg">…</VsGlassSurface>
<VsGlassSurface level="g3" plate>…</VsGlassSurface>   <!-- 需要文字时 -->
```

| 等级 | 用在哪 | 承载文字 |
|---|---|---|
| G0 | 内容区、表格、工作台、图片流 | 可以（完全实心） |
| G1 | 导航、搜索、工具条 | 可以；实测最差 4.87:1，遇到更亮底图要提不透明度或回退 |
| G2 | 菜单、浮层、Composer | 可以；最差不低于 5.8:1 |
| G3 | 品牌主视觉、装饰性光学表面、单个重点交互 | **默认不可以**。必须文字时加 `plate` 或 `solid`，并按该处真实底图复测 |

禁止：整站玻璃、玻璃里套玻璃（叠 `backdrop-filter`）、用光晕代替边界或焦点、
给用户图片套玻璃/滤镜、为玻璃常驻 WebGL。

## 4. 组件

### 4.1 用 antd 的部分（已由 `antd-vs-bridge.css` 接上 `--vs-*`）

Button / Input / Search / Select / Dropdown / Menu / Popover / Tooltip / Message /
Modal / Drawer / Checkbox / Radio / Switch。

- 直接写 antd 组件即可，不要自己再包一层。
- 主按钮用 `type="primary"`，危险语义用 `danger`，禁用用原生 `disabled`。
- 图标按钮必须是 `a-button` + 图标 + `aria-label`；不要用裸 `<i>` 当按钮。
- Message 只做轻提示，**不承载唯一重要信息**；需要用户决策时用 Modal。
- 抽屉/对话框的标题要说明目的；`Esc` 与焦点归还是 antd 自带行为，不要覆盖。

### 4.2 新增的 `src/components/ui/`

| 组件 | 关键属性 | 状态 |
|---|---|---|
| `VsGlassSurface` | `level="g0..g3"`、`solid`、`plate`、`radius`、`shadow`、`as` | 材质/回退 |
| `VsFilterChip` | `selected`、`disabled`、`count`，事件 `toggle` | default / hover / selected / focus-visible / disabled |
| `VsImageCard` | `src`、`alt`（必填）、`aspect-ratio`、`object-fit`、`loading`、`width/height`；插槽 `actions` | loading / loaded / error(+retry)；hover/focus 显示操作，触屏常驻 |
| `VsSkeleton` | `width`、`height`、`radius`、`lines` | 脉冲；`prefers-reduced-motion` 下停止 |
| `VsEmptyState` | `title`、`description`、`heading-level`；插槽 `icon`/`actions` | 只写原因与下一步 |
| `VsErrorState` | `message`、`detail`、`retryable`、`retrying`，事件 `retry` | 错误说明 + 恢复路径 |

`VsImageCard` 的 `alt` 是必填 prop：装饰性图片也请给真实描述，不要用空串绕过。

## 5. 自检

```bash
cd frontend
npm run check:vs-tokens    # 令牌与 DESIGN.md 一致性、双主题契约、悬空引用
npm run type-check
npx vitest run
```

改令牌时三处必须同时改：`vs-tokens.css`、必要时 `DESIGN.md` 的 YAML、本文件的速查表。
只改 CSS 不改 DESIGN.md 会让 `check:vs-tokens` 直接报错——这是有意的。
