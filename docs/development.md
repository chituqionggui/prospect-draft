# Development and release

Node.js 22+ runs the renderer and builds the static page. Python 3.10+ builds and verifies distributions. The Skill runtime is the source for validation, rendering, templates and the fictional configuration. The static build embeds that source and its approved fictional fixtures into one HTML file. The Skill ZIP packages the original layout directly. The browser can run from the static ZIP without Node.js or Python.

```sh
npm run build
npm run check
python scripts/release.py audit
python scripts/release.py build
```

The audit validates the staged Git index against the public file list and inspects actual bytes, PNG chunks, JSON, JavaScript, private ignore paths and internal Markdown targets. The build verifies ZIP CRCs, member paths, bytes and per-file hashes, then renders both examples from an independently extracted Skill. When changing public file paths, update the allowlist in `scripts/release.py` together with the change. `python scripts/release.py verify <directory>` checks downloaded assets against the matching source checkout.

## Browser tests

```sh
npm ci --ignore-scripts
npx --no-install playwright-core install chromium
npm run browser
```

Set `CHROME_PATH` to test an existing Chrome installation. Set `PROSPECTDRAFT_STATIC` to an extracted `index.html` to test the package. To regenerate README screenshots, run `node tests/browser.cjs --screenshots`. To regenerate the fictional illustration, run `python scripts/make-demo-art.py` and rebuild the page before testing.

## Verification scope

- Node tests exercise both templates, configurable products and models, evidence and recipient gates, strict URL and content handling, deterministic HTML/plain text, tests versus production, and a standalone CLI invocation from outside the project.
- Simulated Gmail observations cover missing authorization, unavailable browser, account mismatch, uncertain save, recipient and content readback, and preventing a repeated attempt. The release contains no Gmail sender or mailbox automation API.
- Browser tests exercise both templates at 1280, 390 and 320 pixels, hidden image readability, real rich and plain clipboard readback at a browser-routed HTTPS origin, and a local-file fallback with clipboard failure simulated. It also checks controlled profile import, invalid input, and travel through the offline UI.
- Codex installation follows [OpenAI Docs](https://learn.chatgpt.com/docs/build-skills) and the [Agent Skills specification](https://agentskills.io/specification). Browser permissions and tool support vary. The release does not establish live model routing, live Gmail behavior, delivery, or compatibility with every client or agent platform.
- CI runs syntax, offline regressions and packaging on Linux and Windows. The browser regression runs on Linux. Live accounts and paid model invocations are outside CI.

## Version and distribution

Change the package version, Skill metadata, README badges and release notes together. Build clean assets from the audited tag and compare `SHA256SUMS.txt` after downloading them. The early preview release uses a pre-release tag and records the reference commit. Publish new versions for changes to an already published tag.
