"use strict";

const ProspectDraft = (() => {
  const TEMPLATE_IDS = ["A01", "B01"];
  const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i;
  const ID = /^[a-z0-9][a-z0-9-]{0,59}$/i;
  const LOCALE = /^[a-z]{2,3}(?:-[A-Z][a-z]{3})?(?:-[A-Z]{2}|-\d{3})?$/;
  const MARKER = /\{\{|\}\}|\[(?:insert|your |company name|product name)\b/i;
  const CONTROL = /[\u0000-\u001f\u007f\u0085\u2028\u2029]|\p{Cf}/u;
  const MARKUP = /[<>]|&(?:lt|gt|#0*(?:60|62)|#x0*3[ce]);/i;
  const URL_TEXT = /(?:\b[a-z][a-z0-9+.-]*:\s*[/\\]{2}|\b(?:mailto|data|javascript|tel):|(?:^|[\s(])\/\/|\b(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+(?:[\p{L}]{2,}|xn--[\p{L}\p{N}-]+)\b|\b(?:\d{1,3}\.){3}\d{1,3}\b)/iu;

  function fail(field, message) {
    throw new Error(field + " " + message);
  }

  function object(value, field, keys) {
    if (!value || typeof value !== "object" || Array.isArray(value)) fail(field, "must be an object.");
    if (keys && Object.keys(value).some(key => !keys.includes(key))) fail(field, "contains an unknown field.");
    return value;
  }

  function list(value, field, min = 0, max = 500) {
    if (!Array.isArray(value) || value.length < min || value.length > max) fail(field, "has an invalid list length.");
    return value;
  }

  function text(value, field, max, optional = false) {
    if (optional && (value === undefined || value === "")) return "";
    if (typeof value !== "string" || CONTROL.test(value) || value.length > max) fail(field, "has invalid text or length.");
    const clean = value.trim().replace(/ {2,}/g, " ");
    const normalized = clean.normalize("NFKC");
    if (!clean || MARKER.test(normalized)) fail(field, "is empty or contains a placeholder.");
    return clean;
  }

  function editorial(value, field, max, optional = false) {
    const clean = text(value, field, max, optional);
    const normalized = clean.normalize("NFKC").replace(/\u3002/g, ".");
    if (MARKUP.test(normalized) || URL_TEXT.test(normalized)) fail(field, "must be plain text without links.");
    return clean;
  }

  function canonicalName(value, field) {
    const clean = editorial(value, field, 100);
    if (value !== clean) fail(field, "must use canonical spacing.");
    return clean;
  }

  function flag(value, field) {
    if (typeof value !== "boolean") fail(field, "must be a boolean.");
    return value;
  }

  function address(value, field) {
    const email = text(value, field, 254);
    if (!EMAIL.test(email) || email.includes("..") || email.split("@")[0].length > 64 ||
        email.split("@")[0].startsWith(".") || email.split("@")[0].endsWith(".") ||
        email.split("@")[1].split(".").some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) {
      fail(field, "must be one email address.");
    }
    return email;
  }

  function reservedDomain(email) {
    return /@(?:[a-z0-9-]+\.)*(?:example\.(?:com|net|org)|example|invalid|test)$/i.test(email);
  }

  function safeUrl(value, field) {
    if (typeof value !== "string" || !value.startsWith("https://") || /[\s?#\\%]/u.test(value) ||
        /\/\.\.?(?:\/|$)/.test(value)) fail(field, "must be a canonical HTTPS URL without query or fragment.");
    let url;
    try { url = new URL(value); } catch { fail(field, "is an invalid HTTPS URL."); }
    if (url.protocol !== "https:" || url.username || url.password || url.href !== value) fail(field, "is an invalid HTTPS URL.");
    return url;
  }

  function urlFor(value, rules, field) {
    const url = safeUrl(value, field);
    if (!rules.some(rule => rule.origin === url.origin &&
      (rule.pathPrefix === "/" || url.pathname === rule.pathPrefix || url.pathname.startsWith(rule.pathPrefix + "/")))) {
      fail(field, "is outside the configured origin and path allowlist.");
    }
    return url;
  }

  function unique(values, field) {
    const keys = values.map(value => value.toLowerCase());
    if (new Set(keys).size !== keys.length) fail(field, "contains duplicate identifiers or aliases.");
  }

  function validatedConfig(input) {
    const { profile, catalog, locales } = object(input, "configuration", ["profile", "catalog", "locales"]);
    object(profile, "profile", ["schemaVersion", "mode", "company", "sender", "testRecipients", "trusted", "signature"]);
    if (profile.schemaVersion !== 1 || !["demo", "live"].includes(profile.mode)) fail("profile", "has an unsupported version or mode.");
    const company = editorial(profile.company, "profile.company", 100);
    const sender = profile.sender === null ? null : address(profile.sender, "profile.sender");
    if (profile.mode === "demo" && sender !== null) fail("profile.sender", "must be null in demo mode.");
    const testRecipients = list(profile.testRecipients, "profile.testRecipients", 0, 20).map(e => address(e, "test recipient"));
    unique(testRecipients, "test recipients");
    if (profile.mode === "demo" && testRecipients.some(e => !reservedDomain(e))) fail("test recipients", "must use reserved demo domains.");
    const signature = object(profile.signature, "signature", ["mode", "marker"]);
    if (signature.mode === "manual" || signature.mode === "none") {
      if (signature.marker !== undefined) fail("signature.marker", "is only valid with existing mode.");
    } else if (signature.mode === "existing") {
      editorial(signature.marker, "signature.marker", 160);
    } else {
      fail("signature.mode", "must be existing, manual or none.");
    }
    const trusted = object(profile.trusted, "profile.trusted", ["website", "requirements", "image"]);
    for (const kind of ["website", "requirements", "image"]) {
      for (const rule of list(trusted[kind], "trusted " + kind, 0, 50)) {
        object(rule, "trusted rule", ["origin", "pathPrefix"]);
        if (typeof rule.origin !== "string") fail("trusted origin", "must be HTTPS.");
        const u = safeUrl(rule.origin + "/", "trusted origin");
        if (u.origin !== rule.origin) fail("trusted origin", "must be an exact canonical HTTPS origin.");
        if (profile.mode === "demo" && !reservedDomain("demo@" + u.hostname)) fail("trusted origin", "must use a reserved demo domain.");
        if (typeof rule.pathPrefix !== "string" || !/^\/(?:[a-zA-Z0-9._~-]+(?:\/[a-zA-Z0-9._~-]+)*)?$/.test(rule.pathPrefix) ||
            /\/\.\.?(?:\/|$)/.test(rule.pathPrefix)) fail("trusted path", "must be an absolute path without traversal or trailing slash.");
      }
    }
    object(catalog, "catalog", ["products"]);
    const products = list(catalog.products, "products", 1);
    const aliases = (values, field) => list(values ?? [], field, 0, 30).map(value => canonicalName(value, field));
    const identifier = (value, field) => {
      if (typeof value !== "string" || !ID.test(value)) fail(field, "must be a stable identifier.");
      return value;
    };
    const productKeys = [];
    for (const p of products) {
      object(p, "product", ["id", "name", "aliases", "approved", "enabled", "templates", "definition", "applications", "restrictions", "approval", "models", "a01", "b01"]);
      const name = canonicalName(p.name, "product name");
      productKeys.push(...new Set([identifier(p.id, "product id"), name, ...aliases(p.aliases, "product aliases")].map(s => s.toLowerCase())));
      flag(p.approved, "product approval");
      flag(p.enabled, "product enabled");
      editorial(p.definition, "product definition", 350);
      text(p.approval, "product approval source", 250);
      for (const field of ["applications", "restrictions"]) {
        list(p[field], field, field === "applications" ? 1 : 0, 25).forEach(v => editorial(v, field, 200));
      }
      const modelKeys = [];
      for (const m of list(p.models, "models")) {
        object(m, "model", ["id", "aliases", "approved", "enabled", "description"]);
        modelKeys.push(identifier(m.id, "model id"), ...aliases(m.aliases, "model aliases"));
        flag(m.approved, "model approval");
        flag(m.enabled, "model enabled");
        editorial(m.description, "model description", 240);
      }
      unique(modelKeys, "product models");
      const supported = list(p.templates, "product templates", 1, 2);
      if (supported.some(id => !TEMPLATE_IDS.includes(id))) fail("product templates", "contains an unknown template.");
      unique(supported, "product templates");
      if (supported.includes("A01")) {
        object(p.a01, "A01 config", ["evidence", "guidance", "title", "defaultSubject"]);
        identifier(p.a01.evidence, "A01 evidence");
        editorial(p.a01.guidance, "A01 guidance", 500);
        editorial(p.a01.title, "A01 title", 90);
        editorial(p.a01.defaultSubject, "A01 default subject", 130);
      } else if (p.a01 !== undefined) fail("A01 config", "requires A01 support.");
      if (supported.includes("B01")) {
        object(p.b01, "B01 config", ["title", "defaultSubject", "details", "media"]);
        editorial(p.b01.title, "B01 title", 90);
        editorial(p.b01.defaultSubject, "B01 default subject", 150);
        for (const detail of list(p.b01.details, "B01 details", 2, 2)) {
          object(detail, "B01 detail", ["label", "text"]);
          editorial(detail.label, "B01 detail label", 45);
          editorial(detail.text, "B01 detail text", 140);
        }
        const media = p.b01.media;
        if (media !== undefined) {
          object(media, "media", ["kind", "url", "alt"]);
          editorial(media.alt, "media alt", 140);
          if (media.kind === "https") {
            const image = urlFor(media.url, trusted.image, "media URL");
            if (!/\.(?:png|jpe?g)$/i.test(image.pathname)) fail("media URL", "must identify a PNG or JPEG.");
          } else if (media.kind !== "demo" || profile.mode !== "demo" || media.url !== undefined) {
            fail("media", "has an invalid kind or mode.");
          }
        }
      } else if (p.b01 !== undefined) fail("B01 config", "requires B01 support.");
    }
    unique(productKeys, "products");
    object(locales, "locales", ["fallback", "pairs"]);
    if (!LOCALE.test(locales.fallback ?? "")) fail("locales.fallback", "must be a canonical locale.");
    const localeIds = [];
    for (const entry of list(locales.pairs, "locale pairs", 0, 80)) {
      object(entry, "locale pair", ["locale", "enabled", "websiteVerified", "requirementsVerified", "website", "requirements"]);
      if (!LOCALE.test(entry.locale ?? "")) fail("locale", "must be a canonical locale.");
      localeIds.push(entry.locale);
      for (const field of ["enabled", "websiteVerified", "requirementsVerified"]) flag(entry[field], "locale " + field);
      for (const field of ["website", "requirements"]) {
        if (entry[field] === undefined && entry[field + "Verified"] === false) continue;
        urlFor(entry[field], trusted[field], "locale " + field);
      }
    }
    unique(localeIds, "locale pairs");
    return { profile: { ...profile, company, sender, testRecipients }, products, locales };
  }

  function linkPair(locales, input) {
    const find = code => locales.pairs.find(pair => pair.locale.toLowerCase() === code.toLowerCase());
    const ready = pair => pair?.enabled && pair.websiteVerified && pair.requirementsVerified;
    const fallback = find(locales.fallback);
    if (!ready(fallback)) fail("B01", "requires an enabled, verified fallback link pair.");
    const requested = input.localeOverride ?? input.locale;
    const forcedFallback = input.unsupportedLanguage === true && input.localeOverride === undefined;
    const candidate = forcedFallback ? undefined : find(requested ?? locales.fallback);
    const selected = ready(candidate) ? candidate : fallback;
    return {
      ctaLinks: { locale: selected.locale, website: selected.website, requirements: selected.requirements },
      localeNotice: candidate === selected ? "" : "Both links use the configured fallback locale " + selected.locale + "."
    };
  }

  function escape(value) {
    return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }

  function fill(template, values) {
    const rendered = template.replace(/\{\{([a-z]+)\}\}/g, (_, name) => {
      if (!Object.hasOwn(values, name)) fail("template", "contains an unbound field.");
      return values[name];
    });
    if (/\{\{|\}\}/.test(rendered)) fail("template", "contains a placeholder.");
    return rendered;
  }

  function selectProduct(products, inputId) {
    const key = editorial(inputId, "productId", 100).toLowerCase();
    const p = products.find(item => [item.id, item.name, ...(item.aliases ?? [])].some(id => id.toLowerCase() === key));
    if (!p?.approved || !p.enabled) fail("productId", "must identify an approved, enabled product.");
    return p;
  }

  function render(rawConfig, templates, rawInput) {
    const { profile, products, locales } = validatedConfig(rawConfig);
    const input = object(rawInput, "request", ["copyVersion", "mode", "company", "contact", "recipient", "recipientVerified",
      "productId", "modelId", "template", "subject", "reason", "copy", "facts", "conflict", "locale", "localeOverride", "unsupportedLanguage"]);
    if (input.copyVersion !== 2) fail("copyVersion", "must be 2.");
    if (!["test", "production"].includes(input.mode) || (profile.mode === "demo" && input.mode !== "test")) fail("request mode", "is incompatible with this profile.");
    const recipient = address(input.recipient, "recipient");
    if (input.recipientVerified !== true) fail("recipientVerified", "requires confirmation of the single recipient.");
    const testAddress = profile.testRecipients.some(e => e.toLowerCase() === recipient.toLowerCase());
    if (input.mode === "test" ? !testAddress : testAddress || reservedDomain(recipient)) fail("recipient", "is incompatible with the request mode.");
    const facts = object(input.facts, "facts", ["sourceNote", "productFit", "firstContact", "a01Context"]);
    if (input.conflict !== false || facts.productFit !== true) fail("facts", "require a resolved record and confirmed product fit.");
    text(facts.sourceNote, "facts.sourceNote", 1000);
    if (facts.firstContact !== undefined) flag(facts.firstContact, "facts.firstContact");
    if (facts.a01Context !== undefined && !ID.test(facts.a01Context)) fail("facts.a01Context", "is not a valid evidence identifier.");
    for (const field of ["locale", "localeOverride"]) {
      if (input[field] !== undefined && (typeof input[field] !== "string" || !LOCALE.test(input[field]))) fail(field, "must be a canonical locale.");
    }
    if (input.unsupportedLanguage !== undefined) flag(input.unsupportedLanguage, "unsupportedLanguage");

    const p = selectProduct(products, input.productId);
    const modelKey = editorial(input.modelId, "modelId", 100, true).toLowerCase();
    const model = modelKey && p.models.find(m => [m.id, ...(m.aliases ?? [])].some(id => id.toLowerCase() === modelKey));
    if (modelKey && (!model?.approved || !model.enabled)) fail("modelId", "must identify an approved, enabled model of the selected product.");
    const a01Eligible = p.templates.includes("A01") && facts.firstContact === true && facts.a01Context === p.a01.evidence;
    const kind = input.template === undefined ? (a01Eligible ? "A01" : "B01") : input.template;
    if (!p.templates.includes(kind) || (kind === "A01" && !a01Eligible)) fail("template", "is unavailable for this product or evidence.");

    const company = editorial(input.company, "company", 120);
    const contact = editorial(input.contact, "contact", 80, true);
    const reason = editorial(input.reason, "reason", 500);
    const greeting = contact ? "Hi " + contact + "," : "Hello,";
    const isA01 = kind === "A01";
    const layout = isA01 ? p.a01 : p.b01;
    const subject = editorial(input.subject ?? (isA01 ? layout.defaultSubject + " " + company : layout.defaultSubject), "subject", 150);
    const copy = object(input.copy ?? {}, "copy", isA01 ? ["applicationNote", "replyQuestion"] : ["followUp"]);
    const application = isA01 ? editorial(copy.applicationNote, "applicationNote", 480) : "";
    const question = isA01 ? editorial(copy.replyQuestion, "replyQuestion", 180) : "";
    const followUp = !isA01 ? editorial(copy.followUp, "followUp", 220, true) : "";
    if (isA01 && (application.split(p.name).length !== 2 || question.length < 2 || question.indexOf("?") !== question.length - 1)) {
      fail("A01 copy", "must name the approved product once and ask one direct question.");
    }
    const dynamic = [company, contact, subject, reason, application, question, followUp];
    if (input.mode === "production" && dynamic.some(s => /\[\s*(?:test|design|tool)\b/i.test(s.normalize("NFKC")))) {
      fail("production copy", "contains a test marker.");
    }
    const normalizedCopy = dynamic.map(s => s.normalize("NFKC").toLowerCase());
    for (const item of products) {
      for (const candidate of item.models) {
        const pattern = new RegExp("(?:^|[^\\p{L}\\p{N}])" + candidate.id.toLowerCase() + "(?:$|[^\\p{L}\\p{N}])", "u");
        if (normalizedCopy.some(s => pattern.test(s.replace(/\p{Pd}/gu, "-")))) fail("copy", "must put model identifiers in modelId.");
      }
    }

    const modelText = model ? model.id + " " + model.description : "";
    const closing = "Best regards,";
    const { ctaLinks, localeNotice } = isA01 ? { ctaLinks: null, localeNotice: "" } : linkPair(locales, input);
    const paragraphs = [greeting, reason];
    const values = {
      title: escape(layout.title), greeting: escape(greeting), reason: escape(reason),
      company: escape(profile.company), closing: escape(closing)
    };
    let media = null;
    if (isA01) {
      const [before, after] = application.split(p.name);
      values.application = escape(before) + "<strong>" + escape(p.name) + "</strong>" + escape(after);
      values.question = escape(question);
      values.model = modelText ? fill(templates.paragraph, { body: escape(modelText) }) : "";
      paragraphs.push(application, modelText, question);
    } else {
      const definition = p.name + " " + p.definition;
      const [left, right] = layout.details;
      media = layout.media ?? null;
      Object.assign(values, {
        definition: escape(definition),
        model: modelText ? fill(templates.paragraph, { body: escape(modelText) }) : "",
        followup: followUp ? fill(templates.paragraph, { body: escape(followUp) }) : "",
        leftlabel: escape(left.label), lefttext: escape(left.text), rightlabel: escape(right.label), righttext: escape(right.text),
        website: escape(ctaLinks.website), requirements: escape(ctaLinks.requirements), media: ""
      });
      paragraphs.push(definition, modelText, followUp, left.label + "\n" + left.text, right.label + "\n" + right.text,
        "Visit our website: " + ctaLinks.website, "Submit your requirements: " + ctaLinks.requirements);
    }
    const plain = [profile.company, layout.title, ...paragraphs, closing].filter(Boolean).join("\n\n");
    const previewMedia = media?.kind === "demo"
      ? fill(templates.image, { url: templates.demoImage, alt: escape(media.alt) })
      : media ? fill(templates.mediaPlaceholder, { alt: escape(media.alt) }) : "";
    const htmlMedia = media?.kind === "https"
      ? fill(templates.image, { url: escape(media.url), alt: escape(media.alt) })
      : media ? fill(templates.mediaPlaceholder, { alt: escape(media.alt) }) : "";
    const html = fill(templates[kind], { ...values, media: htmlMedia });
    const previewHtml = fill(templates[kind], { ...values, website: "#", requirements: "#", media: previewMedia });
    return {
      copyVersion: 2, mode: input.mode, profileMode: profile.mode, template: kind,
      productId: p.id, modelId: model?.id ?? null, from: profile.sender, to: recipient, cc: [], bcc: [],
      subject: (input.mode === "test" ? "[TEST] " : "") + subject, plain, html, previewHtml,
      ctaLinks, localeNotice, mediaUrl: media?.url ?? null, signature: profile.signature,
      review: { blocks: [profile.company, layout.title, ...paragraphs.filter(s => s && !/^Visit our website: |^Submit your requirements: /.test(s)), closing] }
    };
  }

  return Object.freeze({ render, validatedConfig });
})();

if (typeof module !== "undefined" && module.exports) module.exports = ProspectDraft;
