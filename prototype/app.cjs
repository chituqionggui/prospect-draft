"use strict";

(() => {
  const byId = id => document.getElementById(id);
  const form = byId("draft");
  const fields = form.elements;
  const preview = byId("preview");
  const copyButtons = document.querySelectorAll("[data-copy]");
  const manual = byId("manual");
  const configuration = byId("config-text");
  let config = structuredClone(demo.config);
  let current = null;

  function setOptions(control, options, previous) {
    control.replaceChildren(...options.map(([value, title]) => new Option(title, value)));
    if (options.some(([value]) => value === previous)) control.value = previous;
  }

  function invalidate() {
    current = null;
    preview.replaceChildren();
    byId("subject").textContent = "Render a draft to preview it here.";
    byId("copy-status").textContent = "";
    byId("status").textContent = "";
    manual.hidden = true;
    manual.value = "";
    copyButtons.forEach(button => { button.disabled = true; });
  }

  function selectedProduct() {
    return config.catalog.products.find(p => p.id === fields.productId.value);
  }

  function refreshProduct() {
    const p = selectedProduct();
    setOptions(fields.modelId, [["", "Product only"], ...(p?.models ?? [])
      .filter(m => m.approved && m.enabled).map(m => [m.id, m.id])], fields.modelId.value);
    const labels = { A01: "A01 · Business outreach", B01: "B01 · Product showcase" };
    setOptions(fields.template, (p?.templates ?? []).map(kind => [kind, labels[kind]]), fields.template.value);
    fields.firstContact.checked = false;
    byId("evidence-label").querySelector("span").textContent =
      "First contact. " + (p?.a01?.guidance ?? "No A01 evidence is configured.");
    refreshTemplate();
  }

  function refreshTemplate() {
    byId("a01-fields").hidden = fields.template.value !== "A01";
    byId("b01-fields").hidden = fields.template.value !== "B01";
  }

  function refreshConfig() {
    const demoMode = config.profile.mode === "demo";
    byId("profile").textContent = demoMode ? "Fictional demo data" : config.profile.company;
    fields.mode.querySelector('[value="production"]').disabled = demoMode;
    setOptions(fields.productId, config.catalog.products.filter(p => p.approved && p.enabled).map(p => [p.id, p.name]), "");
    setOptions(fields.locale, [["", "Configured default"], ...config.locales.pairs.map(p => [p.locale, p.locale])], "");
    configuration.value = JSON.stringify(config, null, 2);
    refreshProduct();
  }

  function renderForm() {
    invalidate();
    const get = field => fields[field].value;
    const copy = get("template") === "A01"
      ? { applicationNote: get("applicationNote"), replyQuestion: get("replyQuestion") }
      : { followUp: get("followUp") };
    try {
      const request = {
        copyVersion: 2, mode: get("mode"), company: get("company"), contact: get("contact"),
        recipient: get("recipient"), recipientVerified: fields.recipientVerified.checked,
        productId: get("productId"), modelId: get("modelId"), template: get("template"),
        subject: get("subject") || undefined, reason: get("reason"), copy, conflict: false,
        facts: {
          sourceNote: get("sourceNote"), productFit: fields.fit.checked, firstContact: fields.firstContact.checked,
          a01Context: fields.firstContact.checked ? selectedProduct()?.a01?.evidence : undefined
        },
        locale: get("locale") || undefined
      };
      current = ProspectDraft.render(config, demo.templates, request);
      byId("subject").textContent = current.subject;
      preview.innerHTML = current.previewHtml;
      preview.querySelectorAll("a").forEach(a => a.removeAttribute("href"));
      copyButtons.forEach(button => { button.disabled = false; });
      byId("status").textContent = current.localeNotice || "Draft ready for review.";
    } catch (error) {
      byId("status").textContent = error.message;
    }
  }

  function loadExample(name) {
    form.reset();
    config = structuredClone(demo.config);
    refreshConfig();
    const example = demo.examples[name];
    for (const field of ["company", "contact", "recipient", "subject", "reason", "productId", "mode"]) {
      fields[field].value = example[field] ?? "";
    }
    refreshProduct();
    fields.template.value = example.template ?? "A01";
    fields.modelId.value = example.modelId ?? "";
    fields.locale.value = example.locale ?? "";
    fields.recipientVerified.checked = true;
    fields.fit.checked = true;
    fields.firstContact.checked = example.facts.firstContact;
    fields.sourceNote.value = example.facts.sourceNote;
    for (const [key, value] of Object.entries(example.copy)) fields[key].value = value;
    refreshTemplate();
    renderForm();
  }

  function applyConfig(contents) {
    try {
      if (contents.length > 2_000_000) throw new Error("Configuration is too large.");
      let candidate;
      try { candidate = JSON.parse(contents); } catch { throw new Error("Configuration must be valid JSON."); }
      ProspectDraft.validatedConfig(candidate);
      config = candidate;
      form.reset();
      refreshConfig();
      invalidate();
      byId("status").textContent = "Configuration loaded. Enter the draft details.";
    } catch (error) {
      invalidate();
      byId("status").textContent = error.message;
    }
  }

  async function copy(kind) {
    if (!current) return;
    manual.hidden = true;
    const message = current;
    try {
      if (kind === "html") {
        await navigator.clipboard.write([new ClipboardItem({
          "text/html": new Blob([message.html], { type: "text/html" }),
          "text/plain": new Blob([message.plain], { type: "text/plain" })
        })]);
      } else {
        await navigator.clipboard.writeText(message[kind]);
      }
      if (current === message) byId("copy-status").textContent = "Copied to clipboard.";
    } catch {
      if (current !== message) return;
      if (kind === "html") {
        preview.focus();
        const range = document.createRange();
        range.selectNodeContents(preview);
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
        byId("copy-status").textContent = "Use your system Copy shortcut on the selection. If rich text is unavailable, use Copy plain text.";
      } else {
        manual.hidden = false;
        manual.value = message[kind];
        manual.focus();
        manual.select();
        byId("copy-status").textContent = "Use your system Copy shortcut on the selected text.";
      }
    }
  }

  document.addEventListener("copy", event => {
    const selection = window.getSelection();
    if (!current || !event.clipboardData || selection.rangeCount !== 1) return;
    const range = selection.getRangeAt(0);
    if (range.startContainer !== preview || range.endContainer !== preview ||
        range.startOffset !== 0 || range.endOffset !== preview.childNodes.length) return;
    event.clipboardData.setData("text/html", current.html);
    event.clipboardData.setData("text/plain", current.plain);
    event.preventDefault();
  });

  form.addEventListener("submit", event => { event.preventDefault(); renderForm(); });
  form.addEventListener("input", invalidate);
  fields.productId.addEventListener("change", refreshProduct);
  fields.template.addEventListener("change", refreshTemplate);
  copyButtons.forEach(button => button.addEventListener("click", () => copy(button.dataset.copy)));
  byId("demo-a").addEventListener("click", () => loadExample("a01"));
  byId("demo-b").addEventListener("click", () => loadExample("b01"));
  byId("clear").addEventListener("click", () => { form.reset(); refreshConfig(); invalidate(); });
  byId("apply-config").addEventListener("click", () => applyConfig(configuration.value));
  byId("config-file").addEventListener("change", async event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error("Configuration is too large.");
      const data = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      configuration.value = data;
      applyConfig(data);
    } catch {
      invalidate();
      byId("status").textContent = "Choose a readable UTF-8 JSON file smaller than 2 MB.";
    }
  });
  byId("version").textContent = "ProspectDraft " + demo.version;
  refreshConfig();
})();
