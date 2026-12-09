# Security

Use this repository's [private vulnerability form](https://github.com/chituqionggui/prospect-draft/security/advisories/new) to report security issues. Include a minimal fictional example and the affected version. Omit real customer data, recipient addresses, tokens, and browser session details from reports.

ProspectDraft processes one request with explicitly chosen local configuration. Review files before importing them. A configuration maintainer controls trusted origins, paths, product approvals and consent for test addresses. Request evidence cannot change that configuration. An origin allowlist governs the literal output targets. Site operators remain responsible for redirects and any changes to approved pages.

Review [the workflow boundary](docs/usage.md#security-and-privacy) and [the configuration rules](docs/configuration.md).
