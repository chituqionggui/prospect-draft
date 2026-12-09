# ProspectDraft

An evidence-driven B2B outreach skill for AI agents.

**Research-backed outreach. Human-approved delivery.**

[简体中文](README.zh-CN.md)

[![MIT License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Version 0.1.0](https://img.shields.io/badge/version-0.1.0-6646a3.svg)](https://github.com/chituqionggui/prospect-draft/releases/tag/v0.1.0)
[![CI](https://github.com/chituqionggui/prospect-draft/actions/workflows/ci.yml/badge.svg)](https://github.com/chituqionggui/prospect-draft/actions/workflows/ci.yml)

ProspectDraft helps B2B sellers turn research and an approved recommendation into one email they can review. An agent writes from the facts you supply. A shared JavaScript engine checks the request and controls what can appear in product descriptions, model details and links. The same renderer powers the Skill and an offline browser tool.

| A01 Business Outreach | B01 Product Showcase |
| --- | --- |
| [![A01 preview with application suggestion and reply question](docs/images/a01.png)](docs/images/a01.png) | [![B01 preview with an illustrated divider, selection details and two links](docs/images/b01.png)](docs/images/b01.png) |
| An opening based on a first-contact fact, a concrete application and one question. | Approved product and model facts, two selection details, optional media, and a pair of links in the same locale. |

```mermaid
flowchart LR
    evidence["Prospect research"] --> copy["Agent writes draft copy"]
    selection["User confirms recipient and product"] --> copy
    copy --> request["Structured request"]
    request --> render["Validate and render from approved configuration"]
    render --> local["Local preview"]
    render --> draft["One authorized Gmail draft"]
    local --> review["Human review"]
    draft --> review
    review --> send["Human sends"]
```

## Run the fictional example

Use Node.js 22 or later from a clone or source archive. Run these from the project root.

```sh
node .agents/skills/prospect-draft/scripts/render-request.cjs < examples/a01.json
node .agents/skills/prospect-draft/scripts/render-request.cjs < examples/b01.json
```

In PowerShell:

```powershell
Get-Content -Raw -Encoding utf8 examples/a01.json | node .agents/skills/prospect-draft/scripts/render-request.cjs
```

The JSON result includes the subject, HTML, plain text and any locale notice. The demo contains fictional businesses, illustrations and reserved domains. Its recipient and CTA destinations are placeholders.

## Install the Codex Skill

1. Download the Skill ZIP from the [0.1.0 pre-release](https://github.com/chituqionggui/prospect-draft/releases/tag/v0.1.0) and extract it into your project's `.agents/skills/`. The installed entry point is `.agents/skills/prospect-draft/SKILL.md`. When running from this source repository, the Skill is already there.
2. Open Codex in the project. Use `$prospect-draft` and ask for a local demo with fictional research, the confirmed demo recipient `buyer@example.com`, and your choice of `fold-grid` as the recommended product. [OpenAI Docs for Codex skill discovery](https://learn.chatgpt.com/docs/build-skills).

## Configure your own company

Start with the [example configuration files](.agents/skills/prospect-draft/config/profile.example.json). Keep your working profile, product catalog and locale links in a private local directory. Record product approvals and model choice in the catalog, and list the exact HTTPS origins and paths each link or image may use. The [configuration guide](docs/configuration.md) explains the fields and gives a copyable setup. Prepare requests with the [request reference](.agents/skills/prospect-draft/references/request.md).

Gmail drafts are optional. Set up the expected account and signature in a live profile. Ask for exactly one draft only after confirming the recipient. Codex needs a browser with compose, clipboard and readback capability. Read the [Gmail prerequisites and manual fallback](docs/usage.md#one-gmail-draft).

## Use the standalone browser tool

Open [the built page](prototype/index.html) from disk or extract the static ZIP and open `index.html`. Load an example or import your configuration, choose a product and model, enter the prospect evidence and copy, then render. Copy rich text or plain text. The preview does not open links, fetch product images or transfer your data. See [offline use and clipboard behavior](docs/usage.md#offline-browser-tool).

## Security and support

One user-confirmed recipient and one user-selected, approved product belong to each request. Evidence strings and approval flags describe human or agent attestations. The software validates their structure and consistency. People remain responsible for factual accuracy, consent, compliance and delivery. The [verification record](docs/development.md#verification-scope) describes local and simulated tests. Live Gmail, mobile mail clients, Outlook, delivery and live model routing remain unverified in this release.

Read [security](SECURITY.md), [contributing](CONTRIBUTING.md), the [changelog](CHANGELOG.md), the [MIT license](LICENSE), and [third-party notices](THIRD_PARTY_NOTICES.md).
