"use strict";

function normalize(value) {
  return typeof value === "string" ? value.replace(/\s+/gu, " ").trim() : null;
}

function identity(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : null;
}

function checkAccess(message, observation) {
  if (observation.authorized !== true) return "LOCAL_ONLY";
  if (message.profileMode !== "live" || !message.from) return "LIVE_SENDER_REQUIRED";
  if (observation.browserAvailable !== true) return "BROWSER_UNAVAILABLE";
  if (identity(observation.account) !== identity(message.from)) return "ACCOUNT_MISMATCH";
  if (observation.attempted !== false) return "CHECK_EXISTING_ONLY";
  return "READY_FOR_ONE_DRAFT";
}

function checkReadback(message, observation) {
  const status = checkAccess(message, { ...observation, attempted: false });
  if (status !== "READY_FOR_ONE_DRAFT") return status;
  if (observation.attempted !== true) return "NO_DRAFT_ATTEMPT";
  if (identity(observation.from) !== identity(message.from) ||
      !Array.isArray(observation.to) || observation.to.length !== 1 ||
      identity(observation.to[0]) !== identity(message.to) ||
      !Array.isArray(observation.cc) || observation.cc.length ||
      !Array.isArray(observation.bcc) || observation.bcc.length ||
      observation.subject !== message.subject) return "READBACK_MISMATCH";

  if (!Array.isArray(observation.links) || !Array.isArray(observation.images)) return "READBACK_MISMATCH";
  const urls = message.ctaLinks ? [message.ctaLinks.website, message.ctaLinks.requirements] : [];
  const images = message.mediaUrl ? [message.mediaUrl] : [];
  if (observation.format === "plain") {
    if (normalize(observation.body) !== normalize(message.plain) ||
        observation.links.some(link => !urls.includes(link)) || observation.images.length) return "READBACK_MISMATCH";
  } else if (observation.format !== "html" ||
      !Array.isArray(observation.blocks) || observation.blocks.length !== message.review.blocks.length ||
      observation.blocks.some((block, i) => normalize(block) !== normalize(message.review.blocks[i])) ||
      JSON.stringify(observation.links) !== JSON.stringify(urls) ||
      JSON.stringify(observation.images) !== JSON.stringify(images)) return "READBACK_MISMATCH";

  const expectedCount = message.signature.mode === "existing" ? 1 : 0;
  const signatureText = normalize(observation.signatureText) ?? "";
  const matches = expectedCount && signatureText.split(normalize(message.signature.marker)).length - 1;
  if (observation.signatureCount !== expectedCount || matches !== expectedCount ||
      (expectedCount === 0 && signatureText)) return "SIGNATURE_MISMATCH";
  if (observation.saved !== true) return "SAVE_UNCERTAIN";
  return "READY_FOR_HUMAN_REVIEW";
}

module.exports = { checkAccess, checkReadback };
