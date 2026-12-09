"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { render } = require("../.agents/skills/prospect-draft/runtime/core.cjs");
const { loadConfig, loadTemplates } = require("../.agents/skills/prospect-draft/runtime/data.cjs");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8").replace(/\r\n/g, "\n");
const config = loadConfig();
const templates = loadTemplates();
const examples = Object.fromEntries(["a01", "b01"].map(name => [name, JSON.parse(read("examples/" + name + ".json"))]));
const version = JSON.parse(read("package.json")).version;
if (!read(".agents/skills/prospect-draft/SKILL.md").includes('version: "' + version + '"')) throw new Error("Skill version differs from package.json.");
for (const request of Object.values(examples)) render(config, templates, request);

const app = read("prototype/app.cjs");
const engine = read(".agents/skills/prospect-draft/runtime/core.cjs");
const data = JSON.stringify({ config, templates, examples, version }).replace(/</g, "\\u003c");
const source = read("prototype/shell.html");
const script = engine + "\nconst demo = " + data + ";\n" + app;
if (/<\/script/i.test(script)) throw new Error("Unexpected script closing tag in built page.");
const output = source.replace("<!-- STYLES -->", () => read("prototype/styles.css"))
  .replace("<!-- SCRIPT -->", () => script);
const destination = path.join(root, "prototype/index.html");

if (process.argv.includes("--check")) {
  if (!fs.existsSync(destination) || fs.readFileSync(destination, "utf8").replace(/\r\n/g, "\n") !== output) {
    throw new Error("prototype/index.html is missing or stale. Run npm run build.");
  }
} else {
  fs.writeFileSync(destination, output);
}
