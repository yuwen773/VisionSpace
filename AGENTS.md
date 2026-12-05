# AGENTS.md — VisionSpace Agent Instructions

This file is the coding-agent entry point for design and frontend work. Build, test and backend conventions live in `CLAUDE.md`; design authority lives in `DESIGN.md`.

> **状态**：`DESIGN.md` 当前是 **Design System 3.0 候选契约**（Luminous Minimalism / 光感极简主义），状态 `CANDIDATE_BASELINE`。视觉方向已获产品负责人认可；**共享 UI 基础设施已在 VDS-31 落地**（令牌 `--vs-*`、材质 G0–G3、`src/components/ui/`），**全局导航与响应式外壳在 VDS-32 落地**（`GlobalHeader` / `GlobalBottomNav` / `--shell-*` 尺寸契约，待真实视觉验收）。页面迁移仍待产品负责人确认后按 VDS-33..36 进行。旧《The Living Visual Archive》档案馆规范（巨型衬线、英文眉标、档案编号）**不再作为视觉规则**，只保留在 Git 历史中。

## Before changing any UI

1. Read `DESIGN.md`（根 YAML 是唯一数值源）。
2. Decide which experience the page belongs to and read its surface contract:
   - Landing / Explore / Picture detail / Personal space / Team space / SpaceMind / User center / Auth / Admin → `docs/design/ds3/surfaces.md`
3. Read `docs/design/ds3/materials.md`（G0–G3 材质与阴影）与 `docs/design/ds3/token-map.md`（旧 Token → 新 Token 的 KEEP/ADAPT/REPLACE/DEPRECATE 映射）。
4. Read `docs/design/ds3/references.md`（参考图登记与排除项）与 `docs/design/ds3/visual-acceptance.md`（验收门禁）。
5. 需要看材质实际效果时打开 `docs/design/ds3/lab.html`（独立实验，不接业务、不重建 Playground）。
6. 需要看生产实现的实际效果时，`cd frontend && npm run dev` 打开 `/dev/ui-kit`（**仅开发环境注册**，生产构建不含该路由）。令牌与组件用法见 `docs/design/ds3/vds31-usage.md`，过渡项与已删除项见 `docs/design/ds3/vds31-compat.md`，外壳契约见 `docs/design/ds3/vds32-shell.md`。

## Mandatory rules

- Reuse existing components, Ant Design Vue and project tokens; do not introduce a new UI library, icon set or font.
- Use semantic tokens from `frontend/src/styles/vs-tokens.css` (`--vs-canvas`, `--vs-surface`, `--vs-raised`, `--vs-ink`, `--vs-ink-muted`, `--vs-ink-placeholder`, `--vs-ink-disabled`, `--vs-ink-on-accent`, `--vs-accent`, `--vs-rule`, `--vs-control-border`, `--vs-focus`, `--vs-success`, `--vs-warning`, `--vs-danger`, `--vs-info`, plus `--vs-radius-*`, `--vs-space-*`, `--vs-text-*`, `--vs-shadow-*`); do not add hex/rgb literals inside `.vue` files (layout dimensions excepted). Legacy `--color-*` tokens are a transition layer, not an interface to extend.
- The app shell is a contract, not per-page styling: `GlobalHeader` / `GlobalBottomNav` live in `frontend/src/components/`, and `frontend/src/layout/BasicLayout.vue` owns `--shell-header-bar-height` / `-gap` / `-inset` / `-offset` / `--shell-bottom-nav-space`. Pages must read those variables for fixed offsets instead of hard-coding header heights. See `docs/design/ds3/vds32-shell.md`.
- Tokens load only through `frontend/src/styles/tokens.css` (production and the acceptance harness share it). Do not import individual token files elsewhere; do not inline token blocks in `global.css`.
- Run `npm run check:vs-tokens` after changing tokens: it asserts the two themes define the same token set, that values match `DESIGN.md`'s YAML, and that nothing references an undefined `--vs-*`.
- Every interactive component defines default / hover / focus-visible / active / disabled; add selected / loading / error when applicable.
- Check both themes (`pop` 紫漾 Light / `aurora` 极光 Dark), responsive down to 320px, and WCAG 2.2 AA contrast.
- Keep focus visible; never use `outline: none` without a replacement.
- Touch targets ≥24×24, primary actions ≥44×44.
- Every image has a fixed aspect ratio, alt text and a failure fallback.
- Respect `prefers-reduced-motion`.
- Glass surfaces: follow G0–G3 (`frontend/src/styles/vs-materials.css`); verify text against the **worst-case backdrop**, and raise fill opacity or fall back to G0 when the contrast target fails.
- **G3 must not carry text without verification**: normal text ≥4.5:1, large text ≥3:1, necessary non-text controls ≥3:1. Otherwise use a local solid base (`plate` / `.vs-solid-plate`), a scrim, or fall back to G0/G2.

## Forbidden

- Creating a third theme, a parallel design system, or a second brand accent.
- Giant serif headlines, repeated page names, meaningless English eyebrows or archive numbering.
- Full-screen glass, full-screen glow, a global purple filter.
- Replacing the logo, favicon or brand assets; treating exploratory artwork as approved.
- Adding stock imagery or AI-generated fake works to empty states.
- Inventing membership tiers, statistics, ratings, third-party login, medical analysis or other unconfirmed features from concept drafts.
- Writing `Target` / `Proposed` decisions as if they were implemented.
- Weakening tests or hiding failures to make a change pass.
- Bulk-migrating CSS or rewriting business pages as part of a design-doc task.

## When spec and code disagree

1. Record the difference: spec value, code value, affected surfaces, evidence.
2. Do not decide unilaterally which one is correct.
3. Escalate to the design owner; document any exception with scope and expiry.

## Validation

```bash
# 官方 Google DESIGN.md CLI（建议固定版本 0.4.0）
node <path-to>/@google/design.md/dist/index.js lint DESIGN.md
```

Baseline for the current candidate: **0 errors**；24 warnings，全部为 `orphaned-tokens`（语义色板未被 `components:` 段引用），已在 `docs/design/ds3/VDS-30-verification-report.md` 登记为已知项。Do not treat YAML parsing as an official lint.

## Migration gate

The candidate baseline is frozen (VDS-31 visual foundation, VDS-32 app shell). Formal page migration now runs under Gate B in `docs/design/ds3/visual-acceptance.md`: one page per task, in the agreed order (Explore, then picture detail, then the rest), each with a real-browser screenshot against the reference before it counts as done. Still not allowed: changing business APIs, auth, moderation or space isolation, adding permanent CI gates, rebuilding the Playground, or merging/deploying without explicit authorization.
