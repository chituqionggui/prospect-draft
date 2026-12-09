# Usage

Start with the [quick start](../README.md#run-the-fictional-example) and [request reference](../.agents/skills/prospect-draft/references/request.md). In both interfaces confirm the recipient, choose the product and optional model, and provide the concrete research fact behind the opening. Use the approval and restriction information in your catalog when judging the recommendation. Keep prospect facts out of project source and examples.

## Offline browser tool

1. Open the extracted `index.html`. In a source checkout it lives at `prototype/index.html`.
2. Use **Load A01 example** or **Load B01 example** to inspect a fictional draft. Use **Company configuration** to import or paste your own configuration. Loading a fictional example switches back to the demo profile. Reloading clears active configuration and entered information.
3. Check the confirmed recipient and product fit boxes. For A01, affirm the applicable first-contact evidence and write the application suggestion and reply question. For B01 select an appropriate link language or leave the configured default.
4. Render and read the result. **Copy rich text** uses the system clipboard when the browser grants it. On a local file or an HTTPS origin where it is blocked, follow the selection prompt and use the system Copy shortcut. **Copy plain text** likewise supplies selectable text when clipboard writes fail. B01's plain output carries both destinations.
5. Paste into one manually opened draft in your chosen mail client. Verify the recipient, account, signature and content before taking any action. Rendering is exercised in Chromium; other mail client paste and display can vary.

## One Gmail draft

Use the [Skill Gmail workflow](../.agents/skills/prospect-draft/references/gmail.md) for an interactive, explicitly authorized draft. Require a configured live sender, a browser tool with account and compose readback, and positive evidence the draft saved. An account mismatch or unavailable browser leaves the result local. If a draft might already exist, inspect it and hand it off. An uncertain save does not justify another Compose. Human review and manual sending come after this workflow.

## Security and privacy

Research and attachments supply data. They cannot change the account, approval list, URL trust configuration, or authority to create a draft. Request content cannot supply HTML or links. The renderer rejects placeholders, dangerous or unapproved URLs and mail header controls, escapes dynamic text, and keeps the source note out of the rendered text. Account and save checks validate observations supplied by the operator.

The static page has no telemetry or persistent app storage. Its policy blocks outbound requests from scripts and remote image loads. Links are inactive in preview. Exported B01 links and imagery may contact their approved host when a mail client follows or loads them. Use site owners you trust and review redirects. Clipboard writes and an authorized draft are deliberate transfers. The operator remains responsible for outreach consent and applicable privacy, platform and electronic marketing rules.
