# AGENTS.md — VisionSpace Agent Instructions

This file is the coding-agent entry point for design and frontend work. Build, test and backend conventions live in `CLAUDE.md`; design authority lives in `DESIGN.md`.

> **状态**：`DESIGN.md` 当前是 **Design System 3.0 候选契约**（Luminous Minimalism / 光感极简主义），状态 `CANDIDATE_BASELINE`。视觉方向已获产品负责人认可，参数、实现与冻结待 VDS-31 逐页验证。旧《The Living Visual Archive》档案馆规范（巨型衬线、英文眉标、档案编号）**不再作为视觉规则**，只保留在 Git 历史中。

## Before changing any UI

1. Read `DESIGN.md`（根 YAML 是唯一数值源）。
2. Decide which experience the page belongs to and read its surface contract:
   - Landing / Explore / Picture detail / Personal space / Team space / SpaceMind / User center / Auth / Admin → `docs/design/ds3/surfaces.md`
3. Read `docs/design/ds3/materials.md`（G0–G3 材质与阴影）与 `docs/design/ds3/token-map.md`（旧 Token → 新 Token 的 KEEP/ADAPT/REPLACE/DEPRECATE 映射）。
4. Read `docs/design/ds3/references.md`（参考图登记与排除项）与 `docs/design/ds3/visual-acceptance.md`（验收门禁）。
5. 需要看材质实际效果时打开 `docs/design/ds3/lab.html`（独立实验，不接业务、不重建 Playground）。

## Mandatory rules

- Reuse existing components, Ant Design Vue and project tokens; do not introduce a new UI library, icon set or font.
- Use semantic tokens (`--vs-canvas`, `--vs-surface`, `--vs-raised`, `--vs-ink`, `--vs-muted`, `--vs-accent`, `--vs-rule`, `--vs-control-border`, `--vs-focus`, `--vs-success`, `--vs-warning`, `--vs-danger`, `--vs-info`); do not add hex/rgb literals inside `.vue` files (layout dimensions excepted).
- Every interactive component defines default / hover / focus-visible / active / disabled; add selected / loading / error when applicable.
- Check both themes (`pop` 紫漾 Light / `aurora` 极光 Dark), responsive down to 320px, and WCAG 2.2 AA contrast.
- Keep focus visible; never use `outline: none` without a replacement.
- Touch targets ≥24×24, primary actions ≥44×44.
- Every image has a fixed aspect ratio, alt text and a failure fallback.
- Respect `prefers-reduced-motion`.
- Glass surfaces: follow G0–G3; verify text against the **worst-case backdrop**, and raise fill opacity or fall back to G0 when the contrast target fails.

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

Formal page migration starts only after the product owner freezes the candidate baseline (Gate B in `docs/design/ds3/visual-acceptance.md`). Until then: do not modify production UI, business APIs, CI gates or permissions.
