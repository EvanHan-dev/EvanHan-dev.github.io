# Quiet Motion — Design Standard v1.0

Quiet Reverie remains the visual foundation. Motion exists to communicate a state change, support navigation or explain a technical process, not to compete with content.

## Principles

- Elegant: small distances, smooth easing, restrained timing.
- Subtle: no decorative perpetual animation, cursor trails, excessive parallax, full-page loading effects or staggered body text.
- Meaningful: interactive technical demonstrations show what changes and why.
- Performance: CSS opacity and transform first; no heavy dependency for decorative effects.
- Accessibility: honor prefers-reduced-motion, keep essential information visible without scripts or motion, preserve keyboard and touch operation.

## Application

| Area | Motion |
|---|---|
| Home | One-time hero entrance, gentle link/card feedback |
| About | Subtle profile presentation only when useful |
| Docs / Blog | Stable text; brief interaction feedback |
| Learn / Projects / Architecture | Purposeful state or data-flow demonstrations |
| Tools | Immediate result changes, optional small feedback |

Use approximately 150–250 ms for feedback and 400–650 ms for one-time decorative entrances. No motion is required to complete any task. Simulations are user-driven or offer stop controls; always label illustrative data.

The approved common documentation typography remains separate in src/styles/docs.css. Educational projects belong to the About history, not professional project case studies.
