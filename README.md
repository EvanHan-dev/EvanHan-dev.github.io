[**AGV 현장 구축 및 양산 안정화 — Project Case Study ↗**](https://evanhan-dev.github.io/portal/projects/agv-rollout/)

[EVAN Developers 홈페이지](https://evanhan-dev.github.io/) · [전체 프로젝트](https://evanhan-dev.github.io/portal/projects/)

# EVAN Developers — Quiet Reverie

An Astro developer portal with technical documentation, learning labs, and public-safe project case studies. Real project experience is distinguished from independent demos and fictional visualizations.

## Project DEFAULT

The AGV case study is the reference for future project pages. Use the [project authoring standard](docs/project-default.md), [starter template](templates/project-case-study.astro), shared case study layout, styles, and contextual glossary component.

## Run locally

```sh
npm ci
npm run dev
npm run build
```

## GitHub Pages

This project targets the **user site** repository `EvanHan-dev/EvanHan-dev.github.io`, with `https://evanhan-dev.github.io` as the site URL and no base path. Push to `main`, then select **Settings → Pages → Build and deployment → Source → GitHub Actions**. The included workflow builds with Node 22 and deploys the `dist` artifact. Check **Actions** for the deployment result and open the URL shown by the deployment job. GitHub Pages must be available for the repository's visibility and account plan.

If using a project repository instead, update `site` and set `base` in `astro.config.mjs`, then change root-relative links and the favicon to honor that base path before deploying.

Add approved project content using the Project DEFAULT template and register it in the project listing and search. Review material for confidential information before publishing.

