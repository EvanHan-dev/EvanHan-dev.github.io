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
- Documentation follows basics → practical application → extension. Identify code prerequisites, limitations, and verification methods.
- A reusable default format should follow a mature reference, as established by Project DEFAULT.
- Distinguish confirmed personal experience from general educational examples. No private work materials or fabricated accomplishments.
- Use independently created diagrams and clearly labelled simulated data where useful.
- Validate links, build and existing tests before merging. Code samples that have not been compiled must not be described as verified production code.

## First content batch

Expand the six existing C#, WPF, PLC, Network, Architecture and Database guides. Subsequent batches add depth and related articles, exercises, and usage examples in the existing navigation.

## Editorial voice — applied learning notes

- Korean polite written style (합니다/겠습니다/생각합니다). No casual speech inside published content.
- Begin with why I want to understand a concept and what problem it can solve; explain learning outcomes before syntax.
- Use a reflective developer perspective: practical questions, choices, reasoning, trade-offs, examples, and verification. Do not invent personal anecdotes or imply unverified code was deployed.
- Connect examples to general software development and equipment automation when appropriate, without restricting all content to automation.
- Separate independently authored examples from confirmed project experience; keep internal work material private.
- End with where the concept can be applied, a concrete experiment, and related learning.
- This is a writing guideline inferred from the user's requested tone, not a claim of model retraining.

## Content dates

- Document and journal pages use their earliest Git source commit as the first recorded date and latest source commit as the revision date. These are repository record timestamps, not claims about earlier offline writing or publication times.
- Display date and time in Asia/Seoul (KST); use complete ISO timestamps in semantic time elements. Rebuilding or redeploying does not reset the dates.
- Full history is required for CI. New committed documents inherit dates automatically, while uncommitted local files without history show an unrecorded date.
- Project completion periods are independent of writing dates. AGV completion is user-confirmed 2026-06; do not invent a specific day or time.

## Homepage index and activity

- The homepage is a concise index. Retain the signature hero, About link, section titles, short subtitles and navigation; keep detailed prose inside destination pages.
- Annual GitHub activity counts unique non-merge commits reachable from the deployed site repository revision, grouped by Git author date in KST. All repository paths and contributors count, including content, code, tests and design. This is repository commit activity, not account-wide GitHub contributions, page visits, token use, or time spent.
- The activity graph is built from real repository history; never fabricate daily activity or backdate it to match project completion dates. The year follows the KST build date, and the chart is refreshed on site rebuilds.
