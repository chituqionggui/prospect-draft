# Render a request

Locate the absolute Skill directory and call `node <skill>/scripts/render-request.cjs`. Pass one UTF-8 JSON object via standard input and capture stdout. Use `--config <directory>` when a user designates their own configuration. Relative paths resolve from the terminal's working directory. The bundled fictional profile permits test rendering only. Use `--check-config` before the flag to validate configuration separately. Errors go to stderr and omit supplied field values.

| Request field | Meaning |
| --- | --- |
| `copyVersion` | Set to `2`. |
| `mode` | `test` for a configured test address, or `production` for a confirmed live recipient. |
| `company`, `contact` | Required prospect company and optional first name. |
| `recipient`, `recipientVerified` | One bare email address and an explicit `true` after user confirmation. |
| `productId`, `modelId` | Approved product ID, exact name or alias. Optional approved model ID or alias for that product. |
| `template` | Optional `A01` or `B01`. Omitting it prefers eligible A01, then B01. |
| `subject`, `reason` | Optional subject and required opening. Use short English text without markup or links. |
| `copy` | A01 requires `applicationNote` and `replyQuestion`. B01 accepts only the optional `followUp`. |
| `facts`, `conflict` | Set `conflict` to `false` after resolving conflicts. Provide `facts.sourceNote` and `facts.productFit: true`. For A01 add `firstContact: true` and the product's `a01Context` evidence identifier. |
| `locale`, `localeOverride`, `unsupportedLanguage` | Optional canonical language tag, user override, and boolean for an evidence-backed unsupported language. |

A01 minimal example with the bundled demo:

```json
{
  "copyVersion": 2,
  "mode": "test",
  "company": "Aster Parts Supply",
  "recipient": "buyer@example.com",
  "recipientVerified": true,
  "productId": "fold-grid",
  "reason": "You mentioned frequent changes to the layout of your parts bins.",
  "copy": {
    "applicationNote": "You could try Fold Grid on one shelf during a changeover.",
    "replyQuestion": "Would one shelf be enough to assess the layout?"
  },
  "facts": {
    "sourceNote": "Fictional stockroom interview.",
    "productFit": true,
    "firstContact": true,
    "a01Context": "stockroom-changeover"
  },
  "conflict": false
}
```

The renderer returns `subject`, `html`, `plain`, `previewHtml`, from/to fields, selected template and IDs, paired `ctaLinks`, and `localeNotice`. Use `html` and `plain` for delivery. `previewHtml` uses disabled links and offline media.

The included `config/*.example.json` files illustrate the three configuration objects. For your own configuration keep `profile.json`, `product-catalog.json`, and `locale-links.json` together in a private local directory. Set `profile.mode` to `live`, enter your approved exact HTTPS origins and path prefixes separately for websites, requirements forms and images. Configure the expected Gmail sender only if using draft creation, and use `signature.mode` `existing` with a unique marker, `manual`, or `none`. Use `media.kind: "https"` with an approved PNG or JPEG or omit media. `media.kind: "demo"` is reserved for fictional preview artwork.
