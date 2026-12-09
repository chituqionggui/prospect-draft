"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { TextDecoder } = require("node:util");

const runtime = __dirname;
const configuration = { profile: "profile", catalog: "product-catalog", locales: "locale-links" };

function decode(bytes) {
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function parse(bytes, label) {
  if (bytes.length > 2_000_000) throw new Error(label + " exceeds the size limit.");
  try { return JSON.parse(decode(bytes)); }
  catch { throw new Error(label + " must be valid UTF-8 JSON."); }
}

function loadConfig(directory) {
  const location = directory ?? path.join(runtime, "../config");
  const suffix = directory ? ".json" : ".example.json";
  return Object.fromEntries(Object.entries(configuration).map(([key, name]) => {
    let bytes;
    try { bytes = fs.readFileSync(path.join(location, name + suffix)); }
    catch { throw new Error("Cannot read " + name + suffix + " in the selected configuration directory."); }
    return [key, parse(bytes, name + suffix)];
  }));
}

function loadTemplates() {
  const names = ["A01", "B01", "paragraph", "image", "mediaPlaceholder"];
  return {
    ...Object.fromEntries(names.map(name => [name, fs.readFileSync(path.join(runtime, "templates", name + ".html"), "utf8").trim()])),
    demoImage: "data:image/png;base64," + fs.readFileSync(path.join(runtime, "assets", "divider-tray.png")).toString("base64")
  };
}

async function readStdin() {
  const chunks = [];
  let length = 0;
  for await (const chunk of process.stdin) {
    length += chunk.length;
    if (length > 2_000_000) throw new Error("Standard input exceeds the size limit.");
    chunks.push(chunk);
  }
  return parse(Buffer.concat(chunks), "standard input");
}

module.exports = { loadConfig, loadTemplates, readStdin };
