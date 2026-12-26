import struct
import zlib
import math
from pathlib import Path

def write_png(path: Path, width: int, height: int, rgba_bytes: bytes):
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    raw = bytearray()
    row_len = width * 4
    for y in range(height):
        raw.append(0)
        start = y * row_len
        raw.extend(rgba_bytes[start : start + row_len])

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 6)) + chunk(b"IEND", b"")
    path.write_bytes(png)

def in_rounded_rect(x, y, cx, cy, hw, hh, r):
    dx = abs(x - cx) - (hw - r)
    dy = abs(y - cy) - (hh - r)
    if dx <= 0 and dy <= 0:
        return True
    if dx < 0:
        dx = 0
    if dy < 0:
        dy = 0
    return dx * dx + dy * dy <= r * r

def render_dumbbell_icon(size: int, bg_rgba, fg_scale: float = 0.66):
    buf = bytearray(size * size * 4)
    cx = cy = size / 2.0
    scale = (size * fg_scale) / 512.0

    # Fill background first
    r0, g0, b0, a0 = bg_rgba
    if a0 > 0:
        row = bytes([r0, g0, b0, a0]) * size
        for y in range(size):
            buf[y * size * 4 : (y + 1) * size * 4] = row

    # Dumbbell geometry in 512x512 local space (centered at 0,0)
    # Bar: hw=140, hh=22, r=14
    # Inner plates: cx=±115, hw=28, hh=96, r=16
    # Outer plates: cx=±178, hw=26, hh=70, r=14
    # End caps: cx=±216, hw=12, hh=34, r=8
    min_y = max(0, int(cy - 130 * scale))
    max_y = min(size, int(cy + 130 * scale))
    min_x = max(0, int(cx - 240 * scale))
    max_x = min(size, int(cx + 240 * scale))

    for y in range(min_y, max_y):
        ly = (y - cy) / scale
        for x in range(min_x, max_x):
            lx = (x - cx) / scale
            hit_bar = in_rounded_rect(lx, ly, 0, 0, 142, 22, 14)
            hit_inner = in_rounded_rect(abs(lx), ly, 118, 0, 28, 98, 16)
            hit_outer = in_rounded_rect(abs(lx), ly, 178, 0, 26, 70, 14)
            hit_cap = in_rounded_rect(abs(lx), ly, 214, 0, 11, 32, 8)
            if hit_inner or hit_outer or hit_bar or hit_cap:
                # Cyan -> Indigo -> Coral liquid glass gradient across dumbbell
                t = max(0.0, min(1.0, (lx + 225) / 450.0))
                if hit_inner:
                    # Vibrant cyan to sky blue
                    rr = int(34 + 30 * t)
                    gg = int(211 - 45 * t)
                    bb = int(238 + 10 * (1 - t))
                elif hit_outer:
                    # Luminous coral-orange accent
                    rr = int(249 - 10 * t)
                    gg = int(115 + 30 * t)
                    bb = int(95 + 40 * t)
                else:
                    # Frosted glass silver-white bar
                    rr, gg, bb = 241, 245, 249
                idx = (y * size + x) * 4
                buf[idx : idx + 4] = bytes([rr, gg, bb, 255])

    return bytes(buf)

assets_dir = Path("/home/antigravity/fitforge-pro/assets")
assets_dir.mkdir(parents=True, exist_ok=True)

# 1) Adaptive Icon Foreground: 1024x1024 transparent PNG, dumbbell centered in 66% safe zone
write_png(assets_dir / "icon-foreground.png", 1024, 1024, render_dumbbell_icon(1024, (0, 0, 0, 0), 0.66))
# 2) Adaptive Icon Background: 1024x1024 #111827
bg_1024 = bytes([0x11, 0x18, 0x27, 0xFF]) * (1024 * 1024)
write_png(assets_dir / "icon-background.png", 1024, 1024, bg_1024)
# 3) Legacy / Combined Icon: 1024x1024 #111827 + dumbbell
write_png(assets_dir / "icon-only.png", 1024, 1024, render_dumbbell_icon(1024, (0x11, 0x18, 0x27, 0xFF), 0.66))
# 4) Splash Screen: 2732x2732 #F8FAFC background + centered dumbbell mark (Spec §2.2)
write_png(assets_dir / "splash.png", 2732, 2732, render_dumbbell_icon(2732, (0xF8, 0xFA, 0xFC, 0xFF), 0.24))

print("Generated FitForge Pro adaptive icons and splash screen successfully.")
