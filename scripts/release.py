"""Audit the Git index, build reproducible ZIPs, and verify distributions."""
from hashlib import sha256
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
import argparse
import json
import re
import struct
import subprocess
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
SKILL = ".agents/skills/prospect-draft/"
SKILL_FILES = frozenset("""
SKILL.md agents/openai.yaml references/request.md references/gmail.md
references/writing-and-templates.md scripts/render-request.cjs scripts/check-draft.cjs
config/profile.example.json config/product-catalog.example.json config/locale-links.example.json
runtime/core.cjs runtime/data.cjs runtime/draft.cjs runtime/assets/divider-tray.png
runtime/templates/A01.html runtime/templates/B01.html runtime/templates/paragraph.html
runtime/templates/image.html runtime/templates/mediaPlaceholder.html
""".split())
COMMON = ("LICENSE", "THIRD_PARTY_NOTICES.md")
PUBLIC = frozenset(SKILL + name for name in SKILL_FILES) | frozenset("""
.gitattributes .gitignore .github/PULL_REQUEST_TEMPLATE.md
.github/ISSUE_TEMPLATE/bug_report.yml .github/workflows/ci.yml
CHANGELOG.md CONTRIBUTING.md LICENSE README.md README.zh-CN.md SECURITY.md THIRD_PARTY_NOTICES.md
docs/configuration.md docs/development.md docs/usage.md docs/release-notes.md docs/images/a01.png docs/images/b01.png
examples/a01.json examples/b01.json package.json package-lock.json
prototype/app.cjs prototype/index.html prototype/shell.html prototype/styles.css
scripts/build.cjs scripts/make-demo-art.py scripts/release.py tests/render.test.cjs tests/browser.cjs
""".split())
PNG_CHUNKS = {b"IHDR", b"PLTE", b"IDAT", b"IEND", b"sRGB", b"tRNS", b"gAMA", b"cHRM", b"pHYs", b"sBIT"}
EMAIL = re.compile(r"[\w.%+-]+@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}")
DEMO_EMAIL = re.compile(r"@(?:[a-zA-Z0-9-]+\.)*(?:example\.(?:com|net|org)|example|invalid|test|localhost)$", re.I)
SECRETS = [
    re.compile(r"-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----"),
    re.compile(r"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{35,}|AKIA[A-Z0-9]{16}|"
               r"AIza[A-Za-z0-9_-]{35,}|xox[baprs]-[A-Za-z0-9-]{12,}|sk-(?:proj-)?[A-Za-z0-9_-]{40,})\b"),
    re.compile(r"(?i)(?:[A-Z]:[\\/](?:Users|Projects|UserData)[\\/]|/(?:Users|home)/[\w-]+/)"),
]
PORTABLE = re.compile(r"[A-Za-z0-9._/-]+\Z")
STATIC_MAP = {"index.html": "prototype/index.html", **{name: name for name in COMMON}}
MANIFEST = "PACKAGE_MANIFEST.json"
SUMS = "SHA256SUMS.txt"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(blob):
    return sha256(blob).hexdigest()


def version():
    value = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
    require(re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", value), "Release version is invalid")
    return value


def check_path(name):
    parts = name.split("/")
    require(PORTABLE.fullmatch(name) and all(p and p not in (".", "..") for p in parts), "Unsafe file path")


def audit_png(body, name):
    require(body.startswith(b"\x89PNG\r\n\x1a\n"), f"Invalid PNG: {name}")
    position = 8
    chunks = []
    while position < len(body):
        require(position + 12 <= len(body), f"Truncated PNG: {name}")
        size, kind = struct.unpack_from(">I4s", body, position)
        require(kind in PNG_CHUNKS, f"Unexpected PNG metadata: {name}")
        chunks.append(kind)
        position += 12 + size
    require(position == len(body) and chunks[0] == b"IHDR" and chunks[-1] == b"IEND", f"Invalid PNG structure: {name}")


def audit_file(name, body):
    check_path(name)
    require(len(body) < 1_000_000, f"File exceeds size limit: {name}")
    if name.endswith(".png"):
        audit_png(body, name)
        return
    content = body.decode("utf-8")
    normalized = unicodedata.normalize("NFKC", content)
    require(not any(rule.search(normalized) for rule in SECRETS), f"Sensitive pattern in {name}")
    require(all(DEMO_EMAIL.search(match[0]) for match in EMAIL.finditer(normalized)), f"Non-demo address in {name}")


def git(*args):
    return subprocess.check_output(["git", "-C", str(ROOT), *args])


def check_local_references(name, body):
    for match in re.finditer(r"\]\(([^)\s]+)\)", body.decode("utf-8")):
        url = match[1]
        if re.match(r"^[a-z]+:", url, re.I):
            continue
        target = url.split("#", 1)[0]
        if not target:
            continue
        file = (ROOT / PurePosixPath(name).parent / target).resolve()
        require(file.is_relative_to(ROOT) and file.relative_to(ROOT).as_posix() in PUBLIC,
                f"Missing or untracked Markdown link in {name}: {url}")


def audit():
    files = {}
    for item in git("ls-files", "--stage", "-z").decode("utf-8").split("\0"):
        if not item:
            continue
        meta, name = item.split("\t", 1)
        mode, oid, stage = meta.split()
        require(mode in ("100644", "100755") and stage == "0", f"Unexpected Git entry: {name}")
        files[name] = oid
    require(set(files) == PUBLIC, "Index does not match allowlist. Unexpected: " +
            ", ".join(sorted(files.keys() - PUBLIC)) + "; missing: " + ", ".join(sorted(PUBLIC - files.keys())))
    for name, oid in sorted(files.items()):
        body = git("cat-file", "blob", oid)
        require((ROOT / name).is_file() and not (ROOT / name).is_symlink() and (ROOT / name).read_bytes() == body,
                f"Working tree differs from audited index: {name}")
        audit_file(name, body)
        if name.endswith(".json"):
            json.loads(body)
        if name.endswith(".md"):
            check_local_references(name, body)
        if name.endswith(".cjs"):
            subprocess.run(["node", "--check", str(ROOT / name)], check=True)
    for private in ("local/profile.json", "private/config.json", "customers/list.csv", ".env", "browser-profile/session"):
        git("check-ignore", "--no-index", private)
    print(f"Audited {len(files)} indexed files, Markdown targets, JSON, JavaScript syntax and private path rules.")


def layouts():
    ver = version()
    skill = {f"prospect-draft/{name}": SKILL + name for name in SKILL_FILES}
    skill.update({f"prospect-draft/{name}": name for name in COMMON})
    return {f"prospect-draft-skill-v{ver}.zip": skill, f"prospect-draft-static-v{ver}.zip": STATIC_MAP}


def source_bytes(source):
    body = (ROOT / source).read_bytes()
    audit_file(source, body)
    return body


def write_archive(path, layout):
    with ZipFile(path, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name, source in sorted(layout.items()):
            check_path(name)
            entry = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = (0o100644 << 16)
            archive.writestr(entry, source_bytes(source), compress_type=ZIP_DEFLATED, compresslevel=9)


def verify_archive(path, layout):
    entries = []
    with ZipFile(path) as archive:
        require(archive.namelist() == sorted(layout) and archive.testzip() is None,
                f"Invalid archive inventory or CRC: {path.name}")
        for info in archive.infolist():
            check_path(info.filename)
            require(not info.is_dir() and info.external_attr >> 16 == 0o100644 and info.file_size < 1_000_000,
                    f"Unsafe archive member: {path.name}")
            body = archive.read(info)
            require(body == source_bytes(layout[info.filename]), f"Archive differs from source: {info.filename}")
            entries.append({"path": info.filename, "bytes": len(body), "sha256": digest(body)})
    return {"file": path.name, "bytes": path.stat().st_size, "sha256": digest(path.read_bytes()), "entries": entries}


def manifest_for(directory):
    return {
        "name": "ProspectDraft", "version": version(), "copyProtocol": 2,
        "archives": [verify_archive(directory / name, layout) for name, layout in layouts().items()],
    }


def checksums(directory):
    names = [*layouts(), MANIFEST]
    return "".join(digest((directory / name).read_bytes()) + "  " + name + "\n" for name in sorted(names))


def install_probe(directory):
    skill_name = next(iter(layouts()))
    with TemporaryDirectory(prefix="prospect-draft-install-") as temp:
        project = Path(temp) / "workspace"
        target = project / ".agents" / "skills"
        sibling = Path(temp) / "unrelated cwd"
        sibling.mkdir()
        with ZipFile(directory / skill_name) as archive:
            archive.extractall(target)
        start = target / "prospect-draft" / "scripts" / "render-request.cjs"
        for name, template in (("a01", "A01"), ("b01", "B01")):
            request = (ROOT / "examples" / (name + ".json")).read_bytes()
            result = subprocess.run(["node", str(start)], input=request, cwd=sibling,
                                    check=True, stdout=subprocess.PIPE)
            value = json.loads(result.stdout)
            require(value["template"] == template and value["plain"] and value["html"],
                    "Independent install failed to render " + template)
        static = Path(temp) / "offline"
        with ZipFile(directory / next(reversed(layouts()))) as archive:
            archive.extractall(static)
        require((static / "index.html").read_bytes() == (ROOT / STATIC_MAP["index.html"]).read_bytes(),
                "Static installation HTML differs from the audit")


def verify(directory):
    require(json.loads((directory / MANIFEST).read_bytes()) == manifest_for(directory), "Manifest mismatch")
    require((directory / SUMS).read_bytes() == checksums(directory).encode("ascii"), "SHA-256 index mismatch")
    install_probe(directory)
    print(f"Verified two ZIPs, {sum(map(len, layouts().values()))} archive entries, checksums and independent Skill rendering.")


def build(directory):
    subprocess.run(["node", "scripts/build.cjs", "--check"], cwd=ROOT, check=True)
    directory.mkdir(parents=True, exist_ok=True)
    for name, layout in layouts().items():
        write_archive(directory / name, layout)
    manifest = json.dumps(manifest_for(directory), indent=2) + "\n"
    (directory / MANIFEST).write_bytes(manifest.encode("utf-8"))
    (directory / SUMS).write_bytes(checksums(directory).encode("ascii"))
    verify(directory)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("audit", "build", "verify"))
    parser.add_argument("directory", nargs="?", type=Path, default=ROOT / "dist")
    args = parser.parse_args()
    if args.command == "audit":
        audit()
    elif args.command == "build":
        build(args.directory.resolve())
    else:
        verify(args.directory.resolve())


if __name__ == "__main__":
    main()
