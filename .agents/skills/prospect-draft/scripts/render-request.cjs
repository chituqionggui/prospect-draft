#!/usr/bin/env node
"use strict";

const { render, validatedConfig } = require("../runtime/core.cjs");
const { loadConfig, loadTemplates, readStdin } = require("../runtime/data.cjs");

async function main(args) {
  const check = args[0] === "--check-config";
  if (check) args.shift();
  if (args.length && (args.length !== 2 || args[0] !== "--config" || !args[1] || args[1].startsWith("--"))) {
    throw new Error("Usage: node render-request.cjs [--check-config] [--config DIRECTORY]");
  }
  const config = loadConfig(args[1]);
  if (check) {
    validatedConfig(config);
    process.stdout.write("Configuration valid.\n");
    return;
  }
  const result = render(config, loadTemplates(), await readStdin());
  process.stdout.write(JSON.stringify(result) + "\n");
}

main(process.argv.slice(2)).catch(error => {
  process.stderr.write("ProspectDraft: " + error.message + "\n");
  process.exitCode = 1;
});
