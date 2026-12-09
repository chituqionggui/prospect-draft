#!/usr/bin/env node
"use strict";

const { render } = require("../runtime/core.cjs");
const { checkAccess, checkReadback } = require("../runtime/draft.cjs");
const { loadConfig, loadTemplates, readStdin } = require("../runtime/data.cjs");

async function main([phase, flag, directory, extra]) {
  if (!["preflight", "readback"].includes(phase) || flag !== "--config" || !directory || extra !== undefined) {
    throw new Error("Usage: node check-draft.cjs preflight|readback --config DIRECTORY");
  }
  const { request, observation } = await readStdin();
  if (!observation || typeof observation !== "object" || Array.isArray(observation)) {
    throw new Error("An observation object is required.");
  }
  const result = render(loadConfig(directory), loadTemplates(), request);
  const status = phase === "preflight" ? checkAccess(result, observation) : checkReadback(result, observation);
  process.stdout.write(JSON.stringify({ status }) + "\n");
  if (!["READY_FOR_ONE_DRAFT", "READY_FOR_HUMAN_REVIEW"].includes(status)) process.exitCode = 2;
}

main(process.argv.slice(2)).catch(error => {
  process.stderr.write("ProspectDraft: " + error.message + "\n");
  process.exitCode = 1;
});
