# ProspectDraft 0.1.0

ProspectDraft turns prospect research and a user-approved product recommendation into one draft for human review. This first public preview includes A01 Business Outreach, B01 Product Showcase, configurable company and product records, paired locale links, and deterministic HTML and plain-text rendering.

- **Skill ZIP**. Extract it into your project's `.agents/skills/` folder, open Codex in that project and invoke `$prospect-draft`. Rendering requires Node.js 22 or later. The bundled configuration supports the offline fictional example.
- **Static ZIP**. Extract the files and open `index.html`. It runs locally in a modern browser. Rich clipboard support depends on browser permissions. The page offers a manual copy fallback and a plain-text version.
- **Gmail draft preparation**. Requires a compatible, authorized browser session, an approved sender profile and one user-confirmed recipient. Simulated checks cover identity, content and save status. This release has no live Gmail validation. The user reviews and sends.
- **Verification**. Compare downloads with `SHA256SUMS.txt`. `PACKAGE_MANIFEST.json` provides per-file hashes. See [installation and test scope](https://github.com/chituqionggui/prospect-draft/blob/v0.1.0/docs/development.md) for the test boundary.
- **License**. [MIT](https://github.com/chituqionggui/prospect-draft/blob/v0.1.0/LICENSE) and [third-party notices](https://github.com/chituqionggui/prospect-draft/blob/v0.1.0/THIRD_PARTY_NOTICES.md).
