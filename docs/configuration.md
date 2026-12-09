# Company configuration

The Skill includes three fictional examples in [config](../.agents/skills/prospect-draft/config/profile.example.json). For real work, make copies named `profile.json`, `product-catalog.json` and `locale-links.json` in a private directory. The project's `local/` directory is ignored. Prefer a directory outside version control when distributing workspaces. Review any file someone else provides before importing it.

```sh
mkdir -p local
for name in profile product-catalog locale-links; do
  cp ".agents/skills/prospect-draft/config/$name.example.json" "local/$name.json"
done
node .agents/skills/prospect-draft/scripts/render-request.cjs --check-config --config local
node .agents/skills/prospect-draft/scripts/render-request.cjs --config local < examples/b01.json
```

Remain in `demo` mode for the example. For your company change the mode to `live`, enter its name, replace every fictional product and link record, and change or remove demo media. Set the sender to `null` for local rendering only or configure the exact address expected in Gmail. Review test addresses yourself. Configuration files are data and carry no browser or email credentials.

## Profile fields

| Field | Purpose |
| --- | --- |
| `schemaVersion` | `1` for this configuration format. |
| `mode` | `demo` for reserved-domain test rendering or `live` for your company. |
| `company`, `sender` | Display name and the expected Gmail account or `null`. |
| `testRecipients` | Explicitly allowed bare addresses for test mode. Tests are marked in the subject. A test address cannot be reused in production requests. |
| `trusted` | Three allowlists named `website`, `requirements` and `image`. |
| `signature` | `{"mode":"existing","marker":"Your unique signature text"}`, `{"mode":"manual"}`, or `{"mode":"none"}`. Existing mode verifies one already present signature. Manual mode leaves signature work to the human after handoff. |

Each allowlist entry is an exact `origin` such as `https://example.com` and a segment-bound `pathPrefix` such as `/forms`. The path permits `/forms` and `/forms/new`. `/forms-old`, credentials, non-HTTPS links, query strings, fragments, percent-encoded paths and traversal are rejected. Separate allowlists let you use a narrow media directory even where the same host serves other content.

## Approved product catalog

The `products` array keeps stable `id` values, formal `name`, optional `aliases`, `approved` and `enabled` booleans, and an `approval` source note. Keep a controlled `definition`, `applications` and `restrictions`. Models have an ID, optional aliases, approval and enabled states, and a description. A model can be selected only under the selected product. Use unambiguous product names, aliases and identifiers.

Choose supported `templates`. Configure `a01` with `evidence`, `guidance`, `title` and `defaultSubject` for A01. The heading and subject prefix come from configuration. Configure `b01` with `title`, `defaultSubject` and exactly two selection `details` with a `label` and `text` each. Add optional `media` with `kind: "https"`, an allowlisted PNG or JPEG URL, and descriptive `alt` text. Omit media for a text-only showcase. Local preview displays the alt text for remote media. The exported email may request that approved image when a mail client opens it.

## Locale links

Set the fallback tag and provide `pairs` with a unique canonical locale, `enabled`, `websiteVerified`, `requirementsVerified` and the two approved targets. Review both targets for the recorded language. Omit an unverified target or mark its flag false. A partially available locale falls back as a pair. B01 refuses to render when the configured fallback cannot supply both links.

## Static configuration

To import into the static tool, combine the contents of the three JSON files under the keys `profile`, `catalog` and `locales`. You may paste this object into the Company configuration editor or import it as one file. This command outputs the combined JSON from the project root without changing the three original files.

```sh
node -e "console.log(JSON.stringify({profile:require('./local/profile.json'),catalog:require('./local/product-catalog.json'),locales:require('./local/locale-links.json')},null,2))"
```

Treat the combined file as private and keep it outside the release and Git.
