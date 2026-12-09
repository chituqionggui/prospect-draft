# One Gmail draft for review

This optional path needs a browser tool able to inspect the current Google Account, interact with Gmail Compose, read the resulting draft, and observe save status. Local rendering works without it. Offer manual paste when browser or clipboard capabilities are unavailable.

1. Keep the validated request in memory. Obtain explicit authorization for one draft. Use the owner-supplied live configuration and a browser session the user has made available. Before opening Compose, confirm the browser can read the compose window and save state, and verify the actual account address using the Google Account menu. Do not change accounts, sign in, or change settings. If identity cannot be verified or mismatches, exit to local output.
2. Run `node <skill>/scripts/check-draft.cjs preflight --config <directory>` with `{"request": ..., "observation": ...}` on UTF-8 stdin. Set `authorized` and `browserAvailable` only when known, supply the observed `account`, and set `attempted: false` only if Compose has not been attempted for this request. Only `READY_FOR_ONE_DRAFT` permits Compose. After an attempt keep `attempted: true`. With an uncertain window, inspect the existing draft only. Never create another to retry this request.
3. Open one Compose. Verify From and the sole To chip before pasting. Keep Cc and Bcc empty. Set the rendered subject and paste the rendered `text/html` and `text/plain` together through the browser clipboard where supported. Place the body above any existing signature. For `existing` require exactly one existing signature with the configured marker. For `manual` leave the signature for the user after handoff, and in `none` expect no signature. If the visible signature differs from the profile or paste is ambiguous, stop editing and tell the user what remains. Plain paste is an explicit fallback. Never use Send or a send shortcut.
4. Read back the actual observable draft. Recheck account, From, the exact recipient, layout, subject, body, image, link destinations and signature without opening CTA links. For HTML, read the ordered content blocks (`review.blocks` documents their expected order), the two link destinations and image source when present. Use an actual MIME/client source only when available to the browser. Gmail may normalize equivalent HTML, whitespace and image handling. If the actual content or required observation cannot be confirmed, leave the existing window for human review. Do not report verified success.
5. Run `node <skill>/scripts/check-draft.cjs readback --config <directory>` with the same request and the observed fields below. Report `READY_FOR_HUMAN_REVIEW` only after positive evidence that Gmail saved the latest contents of that same draft. If saving is uncertain, inspect that draft entry once without opening another Compose. Leave the draft visible. The user reviews and sends it manually.

| Observation field | Source |
| --- | --- |
| `authorized`, `browserAvailable`, `account`, `attempted` | Explicit user permission, current browser capability, observed Google Account address, and whether Compose was attempted. |
| `from`, `to`, `cc`, `bcc`, `subject` | Compose readback. Recipient fields are arrays of actual addresses. |
| `format` | `html` or `plain`, taken from the selected paste path. |
| `blocks` or `body` | For HTML, ordered visible non-CTA blocks excluding any signature. Include both selection details as separate label/value blocks. For plain text, the entire rendered body before any signature. |
| `links`, `images` | Observed body-only CTA destinations and image URLs. Plain text can contain client-autolinked CTA destinations. |
| `signatureCount`, `signatureText` | Actual signature count and the observed signature area, excluding the body. |
| `saved` | Positive save evidence for the same draft. |

The checker validates consistency of supplied observations. Browser interaction and reporting their source belong to the agent, and human review remains required. When stopping, report whether Compose was attempted and whether a draft could have been saved.
