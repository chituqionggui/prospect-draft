"""Build the fictional divider illustration using only the Python standard library."""
from pathlib import Path
import struct
import zlib

WIDTH, HEIGHT = 580, 212
OUT = Path(__file__).resolve().parents[1] / ".agents/skills/prospect-draft/runtime/assets/divider-tray.png"


def pixel(x, y):
    field = 10 * y // HEIGHT
    background = (229 - field, 223 - field, 245 - field)
    if not (105 <= x <= 475 and 35 <= y <= 177):
        return background
    if not (112 <= x <= 468 and 42 <= y <= 168):
        return (64, 54, 104)
    if 165 <= x <= 414 and 87 <= y <= 123:
        return (190, 162, 247)
    if 249 <= x <= 258 or 322 <= x <= 331 or 98 <= y <= 106:
        return (64, 54, 104)
    return (251, 248, 255)


def chunk(name, data):
    return struct.pack(">I", len(data)) + name + data + struct.pack(">I", zlib.crc32(name + data))


def main():
    rows = bytearray()
    for y in range(HEIGHT):
        rows.append(0)
        for x in range(WIDTH):
            rows.extend(pixel(x, y))
    encoded = b"\x89PNG\r\n\x1a\n"
    encoded += chunk(b"IHDR", struct.pack(">IIBBBBB", WIDTH, HEIGHT, 8, 2, 0, 0, 0))
    encoded += chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_bytes(encoded)


if __name__ == "__main__":
    main()
