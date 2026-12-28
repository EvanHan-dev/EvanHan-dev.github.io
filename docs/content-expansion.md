# Content-first expansion plan

The existing EVAN Developers portal and Quiet Reverie design remain the foundation. This roadmap records the agreed long-term design direction; it does not require redesigning existing pages before publishing content.

| Phase | Area | Long-term standard |
|---|---|---|
| 08 | Documentation | Concept, principles, example, practical use, failure handling, verification and exercises |
| 09 | Learn | Learning roadmap, explanations, quizzes and labs |
| 10 | Architecture | Visual system design, patterns and trade-offs |
| 11 | Tools | Practical browser utilities and usage examples |
| 12 | Journal | Technical exploration, learning, design, ideas and other interests |
| 13 | Search | Connect articles, projects, tools and learning content |
| 14 | Integration & QA | Consistent design, accessibility, build and interaction checks |

## Working rules

- Content first: enrich current pages and link related resources before introducing new sections or rebuilding navigation.
- Cover software engineering broadly; do not limit the portal to industrial automation.
- AI articles explain real development workflows together with the terms, features and mechanisms used in those workflows. Do not split usage guidance from new vocabulary, or substitute release-news lists for practical application. Verify changing product details against official sources, record the relevant date/version, distinguish executed evidence from illustrative prompts, and enrich existing articles as products change. See the AI guidance in blog-default.md.
- Documentation follows basics → practical application → extension. Identify code prerequisites, limitations, and verification methods.
- Apply Engineering Content Standard v3.0 and [Blog writing rules](blog-default.md). Use reference blogs for communication quality, not a mandatory template.
- Distinguish confirmed personal experience from general educational examples. No private work materials or fabricated accomplishments.
- Use independently created diagrams and clearly labelled simulated data where useful.
- Validate links, build and existing tests before merging. Code samples that have not been compiled must not be described as verified production code.

## First content batch

Expand the six existing C#, WPF, PLC, Network, Architecture and Database guides. Subsequent batches add depth and related articles, exercises, and usage examples in the existing navigation.

## Editorial voice — applied learning notes

- Korean polite written style (합니다/겠습니다/생각합니다). No casual speech inside published content.
- Choose an opening and structure suited to the technical subject; do not require learning motivations, objectives or reflections in every article.
- Use a reflective developer perspective: practical questions, choices, reasoning, trade-offs, examples, and verification. Do not invent personal anecdotes or imply unverified code was deployed.
- Connect examples to general software development and equipment automation when appropriate, without restricting all content to automation.
- Separate independently authored examples from confirmed project experience; keep internal work material private.
- Use concrete technical titles, actual implementation where it matters, and concise verification scope. Keep existing URLs when improving titles.
- Blog articles use explicit per-article tag metadata in `src/data/portal.ts`; never infer tags from array positions. Link core Docs in both directions and include genuinely related Learn, Tools or Architecture resources. Prefer improving existing Docs over creating overlapping documents; new Docs are not mandatory per Blog.

## Content dates

- Document and journal pages use their earliest Git source commit as the first recorded date and latest source commit as the revision date. These are repository record timestamps, not claims about earlier offline writing or publication times.
- Display date and time in Asia/Seoul (KST); use complete ISO timestamps in semantic time elements. Rebuilding or redeploying does not reset the dates.
- Full history is required for CI. New committed documents inherit dates automatically, while uncommitted local files without history show an unrecorded date.
- Project completion periods are independent of writing dates. AGV completion is user-confirmed 2026-06; do not invent a specific day or time.

## Homepage index and activity

- The homepage is a concise index. Retain the signature hero, About link, section titles, short subtitles and navigation; keep detailed prose inside destination pages.
- Annual GitHub activity uses EvanHan-dev account commit contributions across repositories, queried with GitHub GraphQL at build time. Only commit counts, grouped by GitHub contribution date, are published; not PRs, issues, reviews or other authors' commits. GitHub contribution eligibility applies.
- Default: built-in Actions token, public repositories only. Optional owner-approved GH_ACTIVITY_READ_TOKEN Actions secret on main builds permits aggregate counts for private repositories visible to that credential. Use only authorized read access; never paste a credential into chat or commit it. No repository names, commit messages, or tokens are emitted. Private activity outside access is not represented.
- Monthly windows and total checks prevent silently truncating a response. API errors display unavailable rather than zero or repository-only fallback. The calendar follows the KST build year; daily GitHub dates are preserved. Daily scheduled builds refresh activity from other repositories; ordinary deployments refresh it as well.

## Responsive Experience v1.0

- One URL and content source for desktop, tablet and mobile. Do not duplicate articles or rely on device detection. The shared header collapses at 960px; the documentation reading layout has its own width thresholds.
- Mobile home keeps the signature hero, a compact resource grid, links to About and technical content, and horizontally scrollable account activity.
- Preserve readable text and local scroll regions for wide tables, code and diagrams. Make primary controls at least 44px high on small screens; use 16px input text. Avoid hover-only actions and respect reduced motion.
- Navigation must remain available without JavaScript. Menu Escape handling, viewport changes and theme persistence use the shared layout.
- Browser regression checks use Chromium at 320, 390, 768, 1024 and 1440 CSS pixels with system font fallbacks and representative routes. This does not replace real-device Safari/Chrome review. Run `node scripts/verify-responsive.mjs` after building with Playwright Chromium installed.
