# Project DEFAULT — Quiet Reverie Case Study

Reference implementation: [AGV rollout](https://evanhan-dev.github.io/portal/projects/agv-rollout/).

## Required narrative
1. Overview: context, objective, personal contribution, tags.
2. Ownership: individual responsibilities, customer requirements, team contributions, collaboration.
3. Technical context: tools, protocols, devices, architecture; contextual term tooltips.
4. Implementation: requirements, choices, execution, illustrated flow or interactive example.
5. Verification: steps, criteria, observed results; clearly identify illustrative criteria.
6. Troubleshooting: symptom, evidence, hypothesis, root cause, individual action, verification, final decision.
7. Outcome: measured results only when approved and supported; team and personal results are distinct.
8. Capabilities: what the contributor can do, tied to evidence.
9. Disclosure: public-safe scope and explicit synthetic/demo labels.

Adapt section names to the domain; omit inapplicable elements rather than inventing experience. Preserve white canvas, Quiet Reverie color tokens, sans-serif subheadings, responsive cards and readable body typography. Real project pages use this default; learning labs remain labs.

## Implementation
- Copy `templates/project-case-study.astro` into `src/pages/portal/projects/<slug>.astro`.
- Use `src/layouts/ProjectCaseStudy.astro` and shared `src/styles/project-case-study.css`.
- Use `src/components/ProjectTerm.astro` with unique id, label, name, definition and project context; support hover, focus, tap and Escape. Keep terms in a project data module when repeated.
- Implement diagrams independently; put demo logic in `src/lib/` and tests in `tests/`.
- Add a project list entry and search metadata; add required route to `scripts/verify-build.mjs`.
- Never copy private customer assets, exact configurations, raw logs, or production figures without approval. Synthetic metrics must be prominently labelled and not presented as accomplishments.
- Run `node --test tests/*.test.mjs`, `npm run build`, and `node scripts/verify-build.mjs`; review desktop/mobile and keyboard interactions; merge after CI succeeds.

The starter lives outside the routed pages and is not deployed as a placeholder.

## Project dates

Supply the source file path to the shared layout. Set completedMonth (YYYY-MM) only when confirmed and appropriate for public disclosure. The record and revision timestamps come from Git history and remain separate from the project completion month. Never invent a day or time for a month-only milestone.
