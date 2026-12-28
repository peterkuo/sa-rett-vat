// Minimalist Saudi RETT & VAT geometric emblem (architectural roof + percentage slash).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.055;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      const px = x + 0.5;
      const py = y + 0.5;
      // Architectural pitched roof + baseline (representing real estate) + % slash/dots
      const roofL = distToSegment(px, py, n * 0.22, n * 0.44, n * 0.50, n * 0.21);
      const roofR = distToSegment(px, py, n * 0.50, n * 0.21, n * 0.78, n * 0.44);
      const wallL = distToSegment(px, py, n * 0.28, n * 0.40, n * 0.28, n * 0.77);
      const wallR = distToSegment(px, py, n * 0.72, n * 0.40, n * 0.72, n * 0.77);
      const base = distToSegment(px, py, n * 0.24, n * 0.77, n * 0.76, n * 0.77);
      const slash = distToSegment(px, py, n * 0.41, n * 0.66, n * 0.59, n * 0.46);
      const dot1 = Math.hypot(u - 0.42, v - 0.48);
      const dot2 = Math.hypot(u - 0.58, v - 0.64);
      const isInk =
        Math.min(roofL, roofR, wallL, wallR, base) < stroke * 0.58 ||
        slash < stroke * 0.48 ||
        dot1 < 0.042 ||
        dot2 < 0.042;
      data.writeUIntBE(isInk ? 0xf5f3ec : 0x1d5c43, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
