# Contributing

Use fictional data in issues, tests, examples, screenshots and pull requests. Describe the task or bug, relevant versions, observed behavior, and a way to reproduce it locally. Use [private reporting](SECURITY.md) for security concerns.

Run `npm run check` and `python scripts/release.py build` before proposing changes. For renderer or static UI work also run the browser checks in [development](docs/development.md#browser-tests). Change the shared renderer in the Skill runtime, then regenerate `prototype/index.html`. A distribution change also needs the explicit release file list updated and audited.

By submitting contributions, you agree that they may be distributed under the project's MIT license and confirm that you have the rights to submit them.
